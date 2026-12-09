import type { GroupWithMembers, Guest, TableRow, TableWithMembers } from './types';
import { buildInviterTree, type InviterSectionModel } from './guestTree';

export const sumPax = (guests: Guest[]) => guests.reduce((total, g) => total + g.pax, 0);

export const unseatedGuests = (guests: Guest[]) => guests.filter(g => g.table_id === null);

/** Members and occupancy are derived from `guest.table_id`, never stored twice. */
export function buildTables(guests: Guest[], tables: TableRow[]): TableWithMembers[] {
  return tables.map(table => {
    const members = guests.filter(g => g.table_id === table.id);
    const occupied = sumPax(members);
    return {
      ...table,
      members,
      occupied,
      remaining: Math.max(0, table.capacity - occupied),
    };
  });
}

/** Next auto-number, tolerant of renamed or deleted tables. */
export function nextTableName(tables: TableRow[]): string {
  const highest = tables.reduce((max, table) => {
    const match = /^Meja\s+(\d+)$/i.exec(table.name.trim());
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return `Meja ${Math.max(highest, tables.length) + 1}`;
}

/**
 * Tables whose seated guests match the query, with non-matching members hidden
 * so searching a name reveals which table that person is at.
 */
export function filterTables(tables: TableWithMembers[], searchQuery: string): TableWithMembers[] {
  const query = searchQuery.toLowerCase().trim();
  if (!query) return tables;

  return tables
    .map(table => ({
      ...table,
      members: table.members.filter(m => m.name.toLowerCase().includes(query)),
    }))
    .filter(table => table.members.length > 0 || table.name.toLowerCase().includes(query));
}

export interface SeatingProgress {
  totalPax: number;
  seatedPax: number;
  unseatedPax: number;
  unseatedCount: number;
}

export function seatingProgress(guests: Guest[]): SeatingProgress {
  const unseated = unseatedGuests(guests);
  const totalPax = sumPax(guests);
  const unseatedPax = sumPax(unseated);

  return {
    totalPax,
    seatedPax: totalPax - unseatedPax,
    unseatedPax,
    unseatedCount: unseated.length,
  };
}

/** Total seats across an event's tables. */
export const seatCapacity = (tables: TableRow[]) => tables.reduce((sum, t) => sum + t.capacity, 0);

/** Whatever is being seated in one move: a single guest or a whole group. */
export interface SeatTarget {
  label: string;
  guestIds: number[];
  pax: number;
  /** The table the target already sits at, or null when unseated. */
  tableId: number | null;
}

export const guestTarget = (guest: Guest): SeatTarget => ({
  label: guest.name,
  guestIds: [guest.id],
  pax: guest.pax,
  tableId: guest.table_id,
});

/** Only the group's members passed in are seated, normally its unseated ones. */
export const groupTarget = (group: GroupWithMembers): SeatTarget => ({
  label: group.name,
  guestIds: group.members.map(m => m.id),
  pax: sumPax(group.members),
  tableId: null,
});

/**
 * The guest tree restricted to people without a table. Groups keep only their
 * unseated members and disappear once all of them are seated.
 */
export function unseatedTree(
  guests: Guest[],
  groups: GroupWithMembers[],
  searchQuery: string
): InviterSectionModel[] {
  const unseatedGroups = groups
    .map(g => {
      const members = unseatedGuests(g.members);
      return { ...g, members, total_pax: sumPax(members) };
    })
    .filter(g => g.members.length > 0);
  return buildInviterTree(unseatedGuests(guests), unseatedGroups, searchQuery);
}

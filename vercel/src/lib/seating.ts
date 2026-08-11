import type { GroupWithMembers, Guest, TableRow, TableWithMembers } from './types';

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

export interface SeatableGroup {
  id: number;
  name: string;
  inviter: string | null;
  /** Only members not already seated somewhere. */
  members: Guest[];
  pax: number;
  fits: boolean;
}

/**
 * Groups offered as a one-tap shortcut when filling a table. Only unseated
 * members count, so a partly seated family can still have its remainder added.
 */
export function seatableGroups(
  groups: GroupWithMembers[],
  remaining: number,
  searchQuery = ''
): SeatableGroup[] {
  const query = searchQuery.toLowerCase().trim();

  return groups
    .map(group => {
      const members = group.members.filter(m => m.table_id === null);
      const pax = sumPax(members);
      return {
        id: group.id,
        name: group.name,
        inviter: group.invited_by,
        members,
        pax,
        fits: pax > 0 && pax <= remaining,
      };
    })
    .filter(group => group.members.length > 0)
    .filter(
      group =>
        !query ||
        group.name.toLowerCase().includes(query) ||
        group.members.some(m => m.name.toLowerCase().includes(query))
    );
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

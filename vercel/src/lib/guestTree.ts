import type { Guest, GroupWithMembers } from './types';

export const INVITED_BY_OPTIONS = ['Papa Kevin', 'Mama Kevin', 'Papa Maria', 'Mama Maria', 'Maria', 'Kevin'];

export interface InviterSectionModel {
  inviter: string;
  groups: GroupWithMembers[];
  ungrouped: Guest[];
  totalPax: number;
}

const sumPax = (guests: Guest[]) => guests.reduce((sum, g) => sum + g.pax, 0);

/**
 * The known inviters plus any other value actually present in the data, so a
 * guest whose invited_by is not one of INVITED_BY_OPTIONS still gets rendered
 * instead of silently vanishing while counting toward the total.
 */
export function deriveInviters(guests: Guest[], groups: GroupWithMembers[]): string[] {
  const known = new Set(INVITED_BY_OPTIONS);
  const extras: string[] = [];

  const consider = (value: string | null) => {
    if (!value || known.has(value)) return;
    known.add(value);
    extras.push(value);
  };

  guests.forEach(g => consider(g.invited_by));
  groups.forEach(g => consider(g.invited_by));

  return [...INVITED_BY_OPTIONS, ...extras];
}

export const ungroupedGuests = (guests: Guest[]) => guests.filter(g => g.group_id === null);

/**
 * Builds the render model for one inviter: their groups and loose guests,
 * filtered by the search query, with pax totals reflecting what is visible.
 */
export function buildInviterSection(
  inviter: string,
  guests: Guest[],
  groups: GroupWithMembers[],
  searchQuery: string
): InviterSectionModel | null {
  const query = searchQuery.toLowerCase().trim();
  const matches = (name: string) => name.toLowerCase().includes(query);

  const inviterGroups = groups
    .filter(g => g.invited_by === inviter)
    .map(g => ({
      ...g,
      members: query ? g.members.filter(m => matches(m.name)) : g.members,
    }))
    .filter(g => !query || g.members.length > 0 || matches(g.name));

  const ungrouped = ungroupedGuests(guests).filter(
    g => g.invited_by === inviter && (!query || matches(g.name))
  );

  if (inviterGroups.length === 0 && ungrouped.length === 0) return null;

  return {
    inviter,
    groups: inviterGroups,
    ungrouped,
    totalPax:
      inviterGroups.reduce((sum, g) => sum + sumPax(g.members), 0) + sumPax(ungrouped),
  };
}

export function buildInviterTree(
  guests: Guest[],
  groups: GroupWithMembers[],
  searchQuery: string
): InviterSectionModel[] {
  return deriveInviters(guests, groups)
    .map(inviter => buildInviterSection(inviter, guests, groups, searchQuery))
    .filter((section): section is InviterSectionModel => section !== null);
}

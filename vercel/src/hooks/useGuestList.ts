'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Group, GroupWithMembers, Guest } from '@/lib/types';

const json = (body: unknown) => ({
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

/**
 * Single source of truth for the guest list. Group membership lives only on
 * `guest.group_id`; a group's members and pax total are derived, so a mutation
 * never has to keep two copies of the same guest in sync.
 */
export function useGuestList() {
  const [guests, setGuests] = useState<Guest[]>([]);
  const [groupMeta, setGroupMeta] = useState<Group[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const groups = useMemo<GroupWithMembers[]>(
    () =>
      groupMeta.map(group => {
        const members = guests.filter(g => g.group_id === group.id);
        return {
          ...group,
          members,
          total_pax: members.reduce((sum, m) => sum + m.pax, 0),
        };
      }),
    [groupMeta, guests]
  );

  const totalPax = useMemo(() => guests.reduce((sum, g) => sum + g.pax, 0), [guests]);

  const load = useCallback(async () => {
    const [guestsRes, groupsRes] = await Promise.all([fetch('/api/guests'), fetch('/api/groups')]);
    const [guestsData, groupsData] = await Promise.all([guestsRes.json(), groupsRes.json()]);
    setGuests(guestsData);
    setGroupMeta(groupsData);
    setIsLoading(false);
    return (groupsData as Group[]).map(g => g.id);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const addGuest = useCallback(
    async (name: string, pax: number, invitedBy: string, groupId: number | null) => {
      const res = await fetch('/api/guests', {
        method: 'POST',
        ...json({ name, pax, invitedBy, groupId }),
      });
      const guest: Guest = await res.json();
      // Prepend to match the newest-first order the API returns.
      setGuests(prev => [guest, ...prev]);
      return guest;
    },
    []
  );

  const updateGuest = useCallback(
    async (id: number, name: string, pax: number, invitedBy: string) => {
      await fetch(`/api/guests/${id}`, { method: 'PUT', ...json({ name, pax, invitedBy }) });
      setGuests(prev =>
        prev.map(g => (g.id === id ? { ...g, name, pax, invited_by: invitedBy } : g))
      );
    },
    []
  );

  const deleteGuest = useCallback(async (id: number) => {
    await fetch(`/api/guests/${id}`, { method: 'DELETE' });
    setGuests(prev => prev.filter(g => g.id !== id));
  }, []);

  const createGroup = useCallback(
    async (name: string, guestIds: number[]) => {
      const selected = guests.filter(g => guestIds.includes(g.id));
      const inviters = Array.from(new Set(selected.map(g => g.invited_by)));
      if (inviters.length > 1) {
        return 'Semua tamu dalam satu grup harus dari pengundang yang sama.';
      }

      const res = await fetch('/api/groups', {
        method: 'POST',
        ...json({ name, invitedBy: inviters[0] ?? null, guestIds }),
      });
      const group: GroupWithMembers = await res.json();
      setGroupMeta(prev => [...prev, group]);
      setGuests(prev => prev.map(g => (guestIds.includes(g.id) ? { ...g, group_id: group.id } : g)));
      return null;
    },
    [guests]
  );

  const addToGroup = useCallback(
    async (groupId: number, guestIds: number[]) => {
      const target = groupMeta.find(g => g.id === groupId);
      const selected = guests.filter(g => guestIds.includes(g.id));
      if (target?.invited_by && selected.some(g => g.invited_by !== target.invited_by)) {
        return 'Tamu harus dari pengundang yang sama dengan grup.';
      }

      await fetch(`/api/groups/${groupId}/members`, { method: 'POST', ...json({ guestIds }) });
      setGuests(prev => prev.map(g => (guestIds.includes(g.id) ? { ...g, group_id: groupId } : g)));
      return null;
    },
    [groupMeta, guests]
  );

  const removeFromGroup = useCallback(async (guestId: number) => {
    // The members DELETE handler ignores the [id] segment; any value routes to it.
    await fetch('/api/groups/0/members', { method: 'DELETE', ...json({ guestIds: [guestId] }) });
    setGuests(prev => prev.map(g => (g.id === guestId ? { ...g, group_id: null } : g)));
  }, []);

  const renameGroup = useCallback(async (id: number, name: string) => {
    await fetch(`/api/groups/${id}`, { method: 'PUT', ...json({ name }) });
    setGroupMeta(prev => prev.map(g => (g.id === id ? { ...g, name } : g)));
  }, []);

  const deleteGroup = useCallback(async (id: number) => {
    await fetch(`/api/groups/${id}`, { method: 'DELETE' });
    setGroupMeta(prev => prev.filter(g => g.id !== id));
    // Matches the schema's ON DELETE SET NULL: members survive, ungrouped.
    setGuests(prev => prev.map(g => (g.group_id === id ? { ...g, group_id: null } : g)));
  }, []);

  return {
    guests,
    groups,
    totalPax,
    isLoading,
    load,
    addGuest,
    updateGuest,
    deleteGuest,
    createGroup,
    addToGroup,
    removeFromGroup,
    renameGroup,
    deleteGroup,
  };
}

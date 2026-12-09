'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  Group,
  GroupWithMembers,
  Guest,
  InviterLimit,
  SeatResult,
  TableRow,
  TableWithMembers,
} from '@/lib/types';
import type { EventId } from '@/lib/events';
import { buildTables } from '@/lib/seating';

const json = (body: unknown) => ({
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

/**
 * Single source of truth for the guest list. Group membership lives only on
 * `guest.group_id`; a group's members and pax total are derived, so a mutation
 * never has to keep two copies of the same guest in sync.
 *
 * Scoped to one event: the page remounts this per event, so sangjit and
 * wedding guests, groups and tables can never bleed into each other.
 */
export function useGuestList(event: EventId) {
  const [guests, setGuests] = useState<Guest[]>([]);
  const [groupMeta, setGroupMeta] = useState<Group[]>([]);
  const [tableMeta, setTableMeta] = useState<TableRow[]>([]);
  /** Inviter name → pax cap for this event; a missing name or 0 means no cap. */
  const [limits, setLimits] = useState<Record<string, number>>({});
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

  const tables = useMemo<TableWithMembers[]>(() => buildTables(guests, tableMeta), [guests, tableMeta]);

  const totalPax = useMemo(() => guests.reduce((sum, g) => sum + g.pax, 0), [guests]);

  /** Pax per inviter across the whole event, regardless of search. */
  const paxByInviter = useMemo(() => {
    const totals: Record<string, number> = {};
    guests.forEach(g => (totals[g.invited_by] = (totals[g.invited_by] ?? 0) + g.pax));
    return totals;
  }, [guests]);

  const load = useCallback(async () => {
    // Guests first, on its own: every GET runs initDb, and concurrent
    // CREATE TABLE / ADD COLUMN can collide while the schema is still being
    // created. One request gets the migration done before the rest fan out.
    const guestsData = await (await fetch(`/api/guests?event=${event}`)).json();

    const [groupsRes, tablesRes, limitsRes] = await Promise.all([
      fetch(`/api/groups?event=${event}`),
      fetch(`/api/tables?event=${event}`),
      fetch(`/api/inviter-limits?event=${event}`),
    ]);
    const [groupsData, tablesData, limitsData] = await Promise.all([
      groupsRes.json(),
      tablesRes.json(),
      limitsRes.json() as Promise<InviterLimit[]>,
    ]);

    setGuests(guestsData);
    setGroupMeta(groupsData);
    setTableMeta(tablesData);
    setLimits(Object.fromEntries(limitsData.map(l => [l.name, l.max_pax])));
    setIsLoading(false);
  }, [event]);

  useEffect(() => {
    load();
  }, [load]);

  /** Returns the reason when refused (the inviter's pax limit), else null. */
  const addGuest = useCallback(
    async (name: string, pax: number, invitedBy: string, groupId: number | null) => {
      const res = await fetch('/api/guests', {
        method: 'POST',
        ...json({ event, name, pax, invitedBy, groupId }),
      });
      const body = await res.json();
      if (!res.ok) return (body.error as string) ?? 'Gagal menambah tamu.';
      // Prepend to match the newest-first order the API returns.
      setGuests(prev => [body as Guest, ...prev]);
      return null;
    },
    [event]
  );

  /** Returns the reason when refused (the inviter's pax limit), else null. */
  const updateGuest = useCallback(
    async (id: number, name: string, pax: number, invitedBy: string) => {
      const res = await fetch(`/api/guests/${id}`, { method: 'PUT', ...json({ name, pax, invitedBy }) });
      if (!res.ok) return ((await res.json()).error as string) ?? 'Gagal mengubah tamu.';
      setGuests(prev =>
        prev.map(g => (g.id === id ? { ...g, name, pax, invited_by: invitedBy } : g))
      );
      return null;
    },
    []
  );

  const setInviterLimit = useCallback(
    async (name: string, maxPax: number) => {
      await fetch('/api/inviter-limits', { method: 'PUT', ...json({ event, name, maxPax }) });
      setLimits(prev => ({ ...prev, [name]: maxPax }));
    },
    [event]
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
        ...json({ event, name, invitedBy: inviters[0] ?? null, guestIds }),
      });
      const group: GroupWithMembers = await res.json();
      setGroupMeta(prev => [...prev, group]);
      setGuests(prev => prev.map(g => (guestIds.includes(g.id) ? { ...g, group_id: group.id } : g)));
      return null;
    },
    [event, guests]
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

  const createTable = useCallback(
    async (name: string) => {
      const res = await fetch('/api/tables', { method: 'POST', ...json({ event, name }) });
      const table: TableRow = await res.json();
      setTableMeta(prev => [...prev, table]);
      return table;
    },
    [event]
  );

  /** Optimistic: the grid settles where it was dropped, then the order is saved. */
  const reorderTables = useCallback(
    async (ids: number[]) => {
      setTableMeta(prev => {
        const byId = new Map(prev.map(t => [t.id, t]));
        const moved = ids.map(id => byId.get(id)).filter((t): t is TableRow => t !== undefined);
        const rest = prev.filter(t => !ids.includes(t.id));
        return [...moved, ...rest].map((t, i) => ({ ...t, sort_order: i + 1 }));
      });
      await fetch('/api/tables/order', { method: 'PUT', ...json({ event, ids }) });
    },
    [event]
  );

  const renameTable = useCallback(async (id: number, name: string) => {
    await fetch(`/api/tables/${id}`, { method: 'PUT', ...json({ name }) });
    setTableMeta(prev => prev.map(t => (t.id === id ? { ...t, name } : t)));
  }, []);

  const deleteTable = useCallback(async (id: number) => {
    await fetch(`/api/tables/${id}`, { method: 'DELETE' });
    setTableMeta(prev => prev.filter(t => t.id !== id));
    // ON DELETE SET NULL: the guests stay, they just lose their seat.
    setGuests(prev => prev.map(g => (g.table_id === id ? { ...g, table_id: null } : g)));
  }, []);

  /**
   * Capacity is enforced by the server, so the local state is only updated once
   * the write is known to have landed.
   */
  const seatGuests = useCallback(async (tableId: number, guestIds: number[]) => {
    const res = await fetch(`/api/tables/${tableId}/members`, {
      method: 'POST',
      ...json({ guestIds }),
    });
    const result: SeatResult = await res.json();

    if (result.ok) {
      setGuests(prev => prev.map(g => (guestIds.includes(g.id) ? { ...g, table_id: tableId } : g)));
    }
    return result;
  }, []);

  const unseatGuests = useCallback(async (guestIds: number[]) => {
    // The members DELETE handler ignores its [id] segment when given guestIds.
    await fetch('/api/tables/0/members', { method: 'DELETE', ...json({ guestIds }) });
    setGuests(prev => prev.map(g => (guestIds.includes(g.id) ? { ...g, table_id: null } : g)));
  }, []);

  const clearTable = useCallback(async (tableId: number) => {
    await fetch(`/api/tables/${tableId}/members`, { method: 'DELETE', ...json({}) });
    setGuests(prev => prev.map(g => (g.table_id === tableId ? { ...g, table_id: null } : g)));
  }, []);

  return {
    guests,
    groups,
    tables,
    totalPax,
    paxByInviter,
    limits,
    setInviterLimit,
    isLoading,
    load,
    createTable,
    reorderTables,
    renameTable,
    deleteTable,
    seatGuests,
    unseatGuests,
    clearTable,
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

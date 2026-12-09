'use client';

import { useMemo, useState } from 'react';
import type { GroupWithMembers, Guest, TableWithMembers } from '@/lib/types';
import { DEFAULT_EVENT, isEventId, type EventId } from '@/lib/events';
import { buildInviterTree, ungroupedGuests } from '@/lib/guestTree';
import { remainingFor } from '@/lib/limits';
import {
  filterTables,
  nextTableName,
  seatCapacity,
  seatingProgress,
  unseatedTree,
  type SeatTarget,
} from '@/lib/seating';
import { useCollapse } from '@/hooks/useCollapse';
import { useGuestList } from '@/hooks/useGuestList';
import { usePersistedState } from '@/hooks/usePersistedState';
import { AddGuestSheet } from '@/components/AddGuestSheet';
import { AssignGroupSheet } from '@/components/AssignGroupSheet';
import { CreateGroupSheet } from '@/components/CreateGroupSheet';
import { Fab } from '@/components/Fab';
import { GroupActionSheet } from '@/components/GroupActionSheet';
import { GuestActionSheet } from '@/components/GuestActionSheet';
import { InviterLimitSheet } from '@/components/InviterLimitSheet';
import { InviterSection } from '@/components/InviterSection';
import { SeatPickerSheet } from '@/components/SeatPickerSheet';
import { SelectionBar } from '@/components/SelectionBar';
import { isTab, StickyHeader, type Tab } from '@/components/StickyHeader';
import { TableActionSheet } from '@/components/TableActionSheet';
import { TableSheet } from '@/components/TableSheet';
import { TablesView } from '@/components/TablesView';

export default function Home() {
  // Both reopen where they were left on this device.
  const [event, setEvent] = usePersistedState<EventId>('undangan:event', DEFAULT_EVENT, isEventId);
  const [tab, setTab] = usePersistedState<Tab>('undangan:tab', 'guests', isTab);

  // Keyed so switching events starts clean: search, selection, collapse state
  // and open sheets all belong to one event's list.
  return (
    <EventGuestList key={event} event={event} onEventChange={setEvent} tab={tab} onTabChange={setTab} />
  );
}

function EventGuestList({
  event,
  onEventChange,
  tab,
  onTabChange,
}: {
  event: EventId;
  onEventChange: (event: EventId) => void;
  tab: Tab;
  onTabChange: (tab: Tab) => void;
}) {
  const list = useGuestList(event);
  const groupCollapse = useCollapse<number>(true); // groups start collapsed
  const inviterCollapse = useCollapse<string>(false); // inviter sections start open
  const tableCollapse = useCollapse<number>(false); // tables start open

  const [searchQuery, setSearchQuery] = useState('');
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  const [addOpen, setAddOpen] = useState(false);
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [assignGroupOpen, setAssignGroupOpen] = useState(false);
  const [actionGuest, setActionGuest] = useState<Guest | null>(null);
  const [actionGroup, setActionGroup] = useState<GroupWithMembers | null>(null);
  const [actionTable, setActionTable] = useState<TableWithMembers | null>(null);
  const [seatingTable, setSeatingTable] = useState<TableWithMembers | null>(null);
  const [seatTarget, setSeatTarget] = useState<SeatTarget | null>(null);
  const [limitInviter, setLimitInviter] = useState<string | null>(null);

  const remainingPax = (inviter: string, except?: Guest) =>
    remainingFor(list.limits, list.paxByInviter, inviter, except);

  const isSearching = searchQuery.trim().length > 0;

  const sections = useMemo(
    () => buildInviterTree(list.guests, list.groups, searchQuery),
    [list.guests, list.groups, searchQuery]
  );

  const visibleTables = useMemo(
    () => filterTables(list.tables, searchQuery),
    [list.tables, searchQuery]
  );

  const progress = useMemo(() => seatingProgress(list.guests), [list.guests]);

  const unseated = useMemo(
    () => unseatedTree(list.guests, list.groups, searchQuery),
    [list.guests, list.groups, searchQuery]
  );

  const maxFree = useMemo(
    () => list.tables.reduce((max, t) => Math.max(max, t.remaining), 0),
    [list.tables]
  );

  /** Table names for the badge on guest rows in the guest list. */
  const tableNameOf = useMemo(() => {
    const byId = new Map(list.tables.map(t => [t.id, t.name]));
    return (guest: Guest) => (guest.table_id === null ? undefined : byId.get(guest.table_id));
  }, [list.tables]);

  /** Group names for the "who invited this, from which group" line on seated rows. */
  const groupNameOf = useMemo(() => {
    const byId = new Map(list.groups.map(g => [g.id, g.name]));
    return (guest: Guest) => (guest.group_id === null ? undefined : byId.get(guest.group_id));
  }, [list.groups]);

  const selectableCount = ungroupedGuests(list.guests).length;

  /** Groups a bulk assign may target: those matching the selection's inviter. */
  const assignableGroups = useMemo(() => {
    const inviters = new Set(
      list.guests.filter(g => selectedIds.has(g.id)).map(g => g.invited_by)
    );
    if (inviters.size !== 1) return list.groups;
    const [inviter] = Array.from(inviters);
    return list.groups.filter(g => g.invited_by === inviter);
  }, [list.groups, list.guests, selectedIds]);

  const exitSelection = () => {
    setSelectionMode(false);
    setSelectedIds(new Set());
  };

  const toggleSelected = (id: number) =>
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });

  const addTable = async () => {
    const table = await list.createTable(nextTableName(list.tables));
    return table;
  };

  // The sheets hold a snapshot, so re-read from live state while they are open.
  const liveActionGroup = actionGroup
    ? list.groups.find(g => g.id === actionGroup.id) ?? null
    : null;
  const liveActionGuest = actionGuest
    ? list.guests.find(g => g.id === actionGuest.id) ?? null
    : null;
  const liveActionTable = actionTable
    ? list.tables.find(t => t.id === actionTable.id) ?? null
    : null;
  const liveSeatingTable = seatingTable
    ? list.tables.find(t => t.id === seatingTable.id) ?? null
    : null;

  const showFab = !selectionMode && !list.isLoading;

  return (
    <div className="mx-auto max-w-xl px-3 pb-28 md:max-w-none md:px-6">
      <StickyHeader
        event={event}
        onEventChange={onEventChange}
        tab={tab}
        onTabChange={next => {
          exitSelection();
          onTabChange(next);
        }}
        totalPax={list.totalPax}
        seatedPax={progress.seatedPax}
        guestCount={list.guests.length}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectionMode={selectionMode}
        onToggleSelectionMode={() => (selectionMode ? exitSelection() : setSelectionMode(true))}
        canSelect={selectableCount > 0}
        onAdd={() => (tab === 'guests' ? setAddOpen(true) : addTable())}
      />

      {list.isLoading ? (
        <p className="py-16 text-center text-gray-500">Memuat…</p>
      ) : list.guests.length === 0 ? (
        <div className="rounded-2xl bg-gray-800 py-16 text-center text-gray-500">
          Belum ada tamu.
          <br />
          Ketuk + untuk menambah.
        </div>
      ) : tab === 'guests' ? (
        sections.length === 0 ? (
          <p className="py-16 text-center text-gray-500">Tidak ada tamu bernama “{searchQuery}”.</p>
        ) : (
          // Wide screens: one column per inviter, side by side, as many as fit
          // at 300px+ each — five inviters sit in a single row on 1080p.
          <div className="md:grid md:grid-cols-[repeat(auto-fit,minmax(300px,1fr))] md:items-start md:gap-3">
            {sections.map(section => (
              <InviterSection
                key={section.inviter}
                section={section}
                collapsed={inviterCollapse.isCollapsed(section.inviter, isSearching)}
                onToggle={inviterCollapse.toggle}
                isGroupCollapsed={id => groupCollapse.isCollapsed(id, isSearching)}
                onToggleGroup={groupCollapse.toggle}
                onOpenGroupActions={setActionGroup}
                onOpenGuestActions={setActionGuest}
                selectionMode={selectionMode}
                selectedIds={selectedIds}
                onSelect={toggleSelected}
                tableName={tableNameOf}
                usedPax={list.paxByInviter[section.inviter] ?? 0}
                limit={list.limits[section.inviter] ?? 0}
                onEditLimit={setLimitInviter}
              />
            ))}
          </div>
        )
      ) : (
        <TablesView
          tables={visibleTables}
          capacity={seatCapacity(list.tables)}
          progress={progress}
          unseated={unseated}
          maxFree={maxFree}
          searchQuery={searchQuery}
          isCollapsed={id => tableCollapse.isCollapsed(id, isSearching)}
          onToggle={tableCollapse.toggle}
          onOpenTableActions={setActionTable}
          onOpenTable={setSeatingTable}
          onOpenGuestActions={setActionGuest}
          onPickSeat={setSeatTarget}
          onSeat={list.seatGuests}
          onUnseat={list.unseatGuests}
          onReorderTables={list.reorderTables}
          groupName={groupNameOf}
          onCreateTable={addTable}
        />
      )}

      {selectionMode && selectedIds.size > 0 ? (
        <SelectionBar
          count={selectedIds.size}
          hasGroups={list.groups.length > 0}
          onCreateGroup={() => setCreateGroupOpen(true)}
          onAddToGroup={() => setAssignGroupOpen(true)}
        />
      ) : (
        showFab && (
          <Fab
            label={tab === 'guests' ? 'Tambah tamu' : 'Tambah meja'}
            onClick={() => (tab === 'guests' ? setAddOpen(true) : addTable())}
          />
        )
      )}

      <AddGuestSheet
        open={addOpen}
        onClose={() => setAddOpen(false)}
        groups={list.groups}
        onAdd={list.addGuest}
        remainingPax={remainingPax}
      />

      <GuestActionSheet
        guest={liveActionGuest}
        groups={list.groups}
        tables={list.tables}
        onClose={() => setActionGuest(null)}
        onUpdate={list.updateGuest}
        onDelete={list.deleteGuest}
        onAddToGroup={list.addToGroup}
        onRemoveFromGroup={list.removeFromGroup}
        onSeat={list.seatGuests}
        onUnseat={list.unseatGuests}
        remainingPax={remainingPax}
      />

      <InviterLimitSheet
        inviter={limitInviter}
        used={limitInviter ? list.paxByInviter[limitInviter] ?? 0 : 0}
        limit={limitInviter ? list.limits[limitInviter] ?? 0 : 0}
        onSave={list.setInviterLimit}
        onClose={() => setLimitInviter(null)}
      />

      <GroupActionSheet
        group={liveActionGroup}
        onClose={() => setActionGroup(null)}
        onRename={list.renameGroup}
        onDelete={list.deleteGroup}
      />

      <TableActionSheet
        table={liveActionTable}
        onClose={() => setActionTable(null)}
        onRename={list.renameTable}
        onClear={list.clearTable}
        onDelete={list.deleteTable}
      />

      <SeatPickerSheet
        target={seatTarget}
        tables={list.tables}
        onSeat={list.seatGuests}
        onClose={() => setSeatTarget(null)}
      />

      <TableSheet
        table={liveSeatingTable}
        unseatedFor={query => unseatedTree(list.guests, list.groups, query)}
        onSeat={list.seatGuests}
        onUnseat={list.unseatGuests}
        onMove={target => {
          setSeatingTable(null);
          setSeatTarget(target);
        }}
        groupName={groupNameOf}
        onClose={() => setSeatingTable(null)}
      />

      <CreateGroupSheet
        open={createGroupOpen}
        onClose={() => setCreateGroupOpen(false)}
        selectedCount={selectedIds.size}
        onCreate={async name => {
          const failure = await list.createGroup(name, Array.from(selectedIds));
          if (!failure) exitSelection();
          return failure;
        }}
      />

      <AssignGroupSheet
        open={assignGroupOpen}
        onClose={() => setAssignGroupOpen(false)}
        groups={assignableGroups}
        selectedCount={selectedIds.size}
        onAssign={async groupId => {
          const failure = await list.addToGroup(groupId, Array.from(selectedIds));
          if (!failure) exitSelection();
          return failure;
        }}
      />
    </div>
  );
}

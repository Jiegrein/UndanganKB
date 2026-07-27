'use client';

import { useMemo, useState } from 'react';
import type { GroupWithMembers, Guest } from '@/lib/types';
import { buildInviterTree, ungroupedGuests } from '@/lib/guestTree';
import { useCollapse } from '@/hooks/useCollapse';
import { useGuestList } from '@/hooks/useGuestList';
import { AddGuestSheet } from '@/components/AddGuestSheet';
import { AssignGroupSheet } from '@/components/AssignGroupSheet';
import { CreateGroupSheet } from '@/components/CreateGroupSheet';
import { Fab } from '@/components/Fab';
import { GroupActionSheet } from '@/components/GroupActionSheet';
import { GuestActionSheet } from '@/components/GuestActionSheet';
import { InviterSection } from '@/components/InviterSection';
import { SelectionBar } from '@/components/SelectionBar';
import { StickyHeader } from '@/components/StickyHeader';

export default function Home() {
  const list = useGuestList();
  const groupCollapse = useCollapse<number>(true); // groups start collapsed
  const inviterCollapse = useCollapse<string>(false); // inviter sections start open

  const [searchQuery, setSearchQuery] = useState('');
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  const [addOpen, setAddOpen] = useState(false);
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [assignGroupOpen, setAssignGroupOpen] = useState(false);
  const [actionGuest, setActionGuest] = useState<Guest | null>(null);
  const [actionGroup, setActionGroup] = useState<GroupWithMembers | null>(null);

  const isSearching = searchQuery.trim().length > 0;

  const sections = useMemo(
    () => buildInviterTree(list.guests, list.groups, searchQuery),
    [list.guests, list.groups, searchQuery]
  );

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

  // The action sheets hold a snapshot, so re-read from live state on open.
  const liveActionGroup = actionGroup
    ? list.groups.find(g => g.id === actionGroup.id) ?? null
    : null;
  const liveActionGuest = actionGuest
    ? list.guests.find(g => g.id === actionGuest.id) ?? null
    : null;

  return (
    <div className="mx-auto max-w-xl px-3 pb-28">
      <StickyHeader
        totalPax={list.totalPax}
        guestCount={list.guests.length}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectionMode={selectionMode}
        onToggleSelectionMode={() => (selectionMode ? exitSelection() : setSelectionMode(true))}
        canSelect={selectableCount > 0}
      />

      {list.isLoading ? (
        <p className="py-16 text-center text-gray-500">Memuat…</p>
      ) : list.guests.length === 0 ? (
        <div className="rounded-2xl bg-gray-800 py-16 text-center text-gray-500">
          Belum ada tamu.
          <br />
          Ketuk + untuk menambah.
        </div>
      ) : sections.length === 0 ? (
        <p className="py-16 text-center text-gray-500">Tidak ada tamu bernama “{searchQuery}”.</p>
      ) : (
        sections.map(section => (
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
          />
        ))
      )}

      {selectionMode && selectedIds.size > 0 ? (
        <SelectionBar
          count={selectedIds.size}
          hasGroups={list.groups.length > 0}
          onCreateGroup={() => setCreateGroupOpen(true)}
          onAddToGroup={() => setAssignGroupOpen(true)}
        />
      ) : (
        !selectionMode && <Fab onClick={() => setAddOpen(true)} />
      )}

      <AddGuestSheet
        open={addOpen}
        onClose={() => setAddOpen(false)}
        groups={list.groups}
        onAdd={list.addGuest}
      />

      <GuestActionSheet
        guest={liveActionGuest}
        groups={list.groups}
        onClose={() => setActionGuest(null)}
        onUpdate={list.updateGuest}
        onDelete={list.deleteGuest}
        onAddToGroup={list.addToGroup}
        onRemoveFromGroup={list.removeFromGroup}
      />

      <GroupActionSheet
        group={liveActionGroup}
        onClose={() => setActionGroup(null)}
        onRename={list.renameGroup}
        onDelete={list.deleteGroup}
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

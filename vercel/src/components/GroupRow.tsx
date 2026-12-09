'use client';

import type { Guest, GroupWithMembers } from '@/lib/types';
import { GuestRow } from './GuestRow';
import { ChevronIcon, MoreIcon } from './icons';
import { PaxMeta } from './ui';

interface GroupRowProps {
  group: GroupWithMembers;
  collapsed: boolean;
  onToggle: (id: number) => void;
  onOpenActions: (group: GroupWithMembers) => void;
  onOpenGuestActions: (guest: Guest) => void;
  tableName: (guest: Guest) => string | undefined;
}

/**
 * Tapping the row expands or collapses — the frequent, harmless action. Group
 * edit and delete live behind the single trailing ⋯ target.
 */
export function GroupRow({
  group,
  collapsed,
  onToggle,
  onOpenActions,
  onOpenGuestActions,
  tableName,
}: GroupRowProps) {
  return (
    <div>
      <div className="flex min-h-[52px] items-center border-t border-gray-700/60 bg-gray-750/40">
        <button
          type="button"
          onClick={() => onToggle(group.id)}
          aria-expanded={!collapsed}
          className="flex min-h-[52px] min-w-0 flex-1 items-center gap-2 pl-4 pr-2 text-left transition-colors hover:bg-gray-700/40 active:bg-gray-700/60"
        >
          <ChevronIcon
            className={`h-4 w-4 flex-shrink-0 text-gray-500 transition-transform ${
              collapsed ? '' : 'rotate-90'
            }`}
          />
          <span className="min-w-0 flex-1 truncate font-medium text-white">{group.name}</span>
          <PaxMeta count={group.members.length} pax={group.total_pax} />
        </button>
        <button
          type="button"
          onClick={() => onOpenActions(group)}
          aria-label={`Aksi untuk grup ${group.name}`}
          className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-gray-700 hover:text-white active:bg-gray-700"
        >
          <MoreIcon className="h-5 w-5" />
        </button>
      </div>
      {!collapsed &&
        group.members.map(member => (
          <GuestRow
            key={member.id}
            guest={member}
            nested
            tableName={tableName(member)}
            selectable={false}
            selected={false}
            onSelect={() => {}}
            onOpenActions={onOpenGuestActions}
          />
        ))}
    </div>
  );
}

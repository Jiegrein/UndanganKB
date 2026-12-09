'use client';

import type { Guest, GroupWithMembers } from '@/lib/types';
import type { InviterSectionModel } from '@/lib/guestTree';
import { GroupRow } from './GroupRow';
import { GuestRow } from './GuestRow';
import { ChevronIcon } from './icons';

interface InviterSectionProps {
  section: InviterSectionModel;
  collapsed: boolean;
  onToggle: (inviter: string) => void;
  isGroupCollapsed: (id: number) => boolean;
  onToggleGroup: (id: number) => void;
  onOpenGroupActions: (group: GroupWithMembers) => void;
  onOpenGuestActions: (guest: Guest) => void;
  selectionMode: boolean;
  selectedIds: Set<number>;
  onSelect: (id: number) => void;
  tableName: (guest: Guest) => string | undefined;
}

/**
 * One card per inviter. Groups and loose guests are indented rows separated by
 * dividers rather than nested cards, which is what buys back the vertical space.
 */
export function InviterSection({
  section,
  collapsed,
  onToggle,
  isGroupCollapsed,
  onToggleGroup,
  onOpenGroupActions,
  onOpenGuestActions,
  selectionMode,
  selectedIds,
  onSelect,
  tableName,
}: InviterSectionProps) {
  return (
    <section className="mb-2.5 overflow-hidden rounded-2xl bg-gray-800 md:mb-0">
      <button
        type="button"
        onClick={() => onToggle(section.inviter)}
        aria-expanded={!collapsed}
        className="flex min-h-[56px] w-full items-center gap-2.5 px-3 text-left transition-colors hover:bg-gray-750 active:bg-gray-750"
      >
        <ChevronIcon
          className={`h-4 w-4 flex-shrink-0 text-gray-400 transition-transform ${
            collapsed ? '' : 'rotate-90'
          }`}
        />
        <span className="min-w-0 flex-1 truncate text-base font-semibold text-white">
          {section.inviter}
        </span>
        <span className="flex-shrink-0 rounded-full bg-emerald-900/50 px-2.5 py-1 text-sm font-medium tabular-nums text-emerald-300">
          {section.totalPax} pax
        </span>
      </button>

      {!collapsed && (
        <div>
          {section.groups.map(group => (
            <GroupRow
              key={group.id}
              group={group}
              collapsed={isGroupCollapsed(group.id)}
              onToggle={onToggleGroup}
              onOpenActions={onOpenGroupActions}
              onOpenGuestActions={onOpenGuestActions}
              tableName={tableName}
            />
          ))}

          {section.ungrouped.length > 0 && (
            <>
              <div className="border-t border-gray-700/60 bg-gray-850 px-4 py-1.5">
                <span className="text-xs font-medium uppercase tracking-wide text-gray-500">
                  Tamu lainnya
                </span>
              </div>
              {section.ungrouped.map(guest => (
                <GuestRow
                  key={guest.id}
                  guest={guest}
                  selectable={selectionMode}
                  selected={selectedIds.has(guest.id)}
                  onSelect={onSelect}
                  onOpenActions={onOpenGuestActions}
                  tableName={tableName(guest)}
                />
              ))}
            </>
          )}
        </div>
      )}
    </section>
  );
}

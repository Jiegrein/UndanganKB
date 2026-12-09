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
  /** The inviter's pax across the whole event, unaffected by search. */
  usedPax: number;
  /** Pax cap for this event; 0 means none. */
  limit: number;
  onEditLimit: (inviter: string) => void;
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
  usedPax,
  limit,
  onEditLimit,
}: InviterSectionProps) {
  const hasLimit = limit > 0;
  const overLimit = hasLimit && usedPax > limit;

  return (
    <section className="mb-2.5 overflow-hidden rounded-2xl bg-gray-800 md:mb-0">
      <div className="flex min-h-[56px] items-center">
        <button
          type="button"
          onClick={() => onToggle(section.inviter)}
          aria-expanded={!collapsed}
          className="flex min-h-[56px] min-w-0 flex-1 items-center gap-2.5 pl-3 pr-2 text-left transition-colors hover:bg-gray-750 active:bg-gray-750"
        >
          <ChevronIcon
            className={`h-4 w-4 flex-shrink-0 text-gray-400 transition-transform ${
              collapsed ? '' : 'rotate-90'
            }`}
          />
          <span className="min-w-0 flex-1 truncate text-base font-semibold text-white">
            {section.inviter}
          </span>
        </button>
        {/* The pax badge doubles as the way to set the inviter's cap. */}
        <button
          type="button"
          onClick={() => onEditLimit(section.inviter)}
          title="Atur batas pax"
          className="mr-2 flex min-h-11 flex-shrink-0 items-center gap-1.5 rounded-xl px-1.5 transition-colors hover:bg-gray-700 active:bg-gray-700"
        >
          <span
            className={`rounded-full px-2.5 py-1 text-sm font-medium tabular-nums ${
              overLimit ? 'bg-red-900/50 text-red-300' : 'bg-emerald-900/50 text-emerald-300'
            }`}
          >
            {hasLimit ? `${usedPax}/${limit}` : section.totalPax} pax
          </span>
          {!hasLimit && <span className="text-xs text-gray-500">Batas</span>}
        </button>
      </div>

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

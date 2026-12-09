'use client';

import type { GroupWithMembers } from '@/lib/types';

interface GroupPickerProps {
  groups: GroupWithMembers[];
  value: number | null;
  onChange: (groupId: number | null) => void;
  label?: string;
  noneLabel?: string;
  emptyHint?: string;
  /** Bulk-assign has no "no group" outcome, so it hides the option. */
  allowNone?: boolean;
}

/**
 * Shared by the add, move and bulk-assign flows. The caller passes only the
 * groups belonging to the relevant inviter, which makes the
 * one-inviter-per-group rule structural instead of a post-hoc validation.
 */
export function GroupPicker({
  groups,
  value,
  onChange,
  label = 'Grup',
  noneLabel = 'Tanpa grup',
  emptyHint,
  allowNone = true,
}: GroupPickerProps) {
  const option = (selected: boolean) =>
    `flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors ${
      selected ? 'bg-emerald-600 text-white' : 'bg-gray-700 text-gray-200 active:bg-gray-600'
    }`;

  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium text-gray-400">{label}</span>
      <div className="max-h-56 space-y-1.5 overflow-y-auto">
        {allowNone && (
          <button type="button" onClick={() => onChange(null)} className={option(value === null)}>
            <span className="min-w-0 flex-1 truncate font-medium">{noneLabel}</span>
          </button>
        )}
        {groups.map(group => (
          <button
            key={group.id}
            type="button"
            onClick={() => onChange(group.id)}
            className={option(value === group.id)}
          >
            <span className="min-w-0 flex-1 truncate font-medium">{group.name}</span>
            <span className="flex-shrink-0 text-xs tabular-nums opacity-75">
              {group.members.length} tamu
            </span>
          </button>
        ))}
      </div>
      {groups.length === 0 && emptyHint && (
        <p className="mt-2 text-xs text-gray-500">{emptyHint}</p>
      )}
    </div>
  );
}

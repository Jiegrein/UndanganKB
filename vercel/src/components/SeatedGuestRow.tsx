'use client';

import type { Guest } from '@/lib/types';

interface SeatedGuestRowProps {
  guest: Guest;
  groupName?: string;
  onOpenActions: (guest: Guest) => void;
  /** Rendered inside a table card, so members are indented. */
  nested?: boolean;
}

/**
 * Two lines on purpose: the invitation name and its pax on top, then which
 * group and inviter it came from — the context needed when seating people.
 */
export function SeatedGuestRow({
  guest,
  groupName,
  onOpenActions,
  nested = true,
}: SeatedGuestRowProps) {
  return (
    <button
      type="button"
      onClick={() => onOpenActions(guest)}
      className={`flex w-full items-start gap-3 border-t border-gray-700/60 py-2.5 pr-3 text-left transition-colors hover:bg-gray-700/40 active:bg-gray-700/60 ${
        nested ? 'pl-8' : 'pl-4'
      }`}
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate text-white">{guest.name}</span>
        <span className="mt-0.5 block truncate text-xs text-gray-400">
          {groupName ?? 'Tanpa grup'} · {guest.invited_by}
        </span>
      </span>
      <span className="mt-0.5 flex-shrink-0 text-sm tabular-nums text-gray-400">
        <span className="font-medium text-emerald-400">{guest.pax}</span> pax
      </span>
    </button>
  );
}

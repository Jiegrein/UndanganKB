'use client';

import type { Guest } from '@/lib/types';
import { PaxMeta } from './ui';

interface GuestRowProps {
  guest: Guest;
  /** Extra left padding so members read as nested under their group. */
  nested?: boolean;
  /** Name of the table this guest sits at, shown as a badge. */
  tableName?: string;
  selectable: boolean;
  selected: boolean;
  onSelect: (id: number) => void;
  onOpenActions: (guest: Guest) => void;
}

/**
 * A guest carries no buttons — the name gets the full row width. Tapping opens
 * the action sheet, or toggles selection while selection mode is active.
 */
export function GuestRow({
  guest,
  nested = false,
  tableName,
  selectable,
  selected,
  onSelect,
  onOpenActions,
}: GuestRowProps) {
  return (
    <button
      type="button"
      onClick={() => (selectable ? onSelect(guest.id) : onOpenActions(guest))}
      className={`flex min-h-[52px] w-full items-center gap-3 border-t border-gray-700/60 pr-3 text-left transition-colors hover:bg-gray-700/40 active:bg-gray-700/60 ${
        nested ? 'pl-11' : 'pl-4'
      } ${selected ? 'bg-emerald-950/40' : ''}`}
    >
      {selectable && (
        <span
          aria-hidden="true"
          className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded border-2 ${
            selected ? 'border-emerald-500 bg-emerald-500' : 'border-gray-500'
          }`}
        >
          {selected && (
            <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={3} className="h-3.5 w-3.5">
              <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </span>
      )}
      <span className="min-w-0 flex-1 truncate text-white">{guest.name}</span>
      {tableName && (
        <span className="max-w-[6rem] flex-shrink-0 truncate rounded-md bg-gray-700 px-1.5 py-0.5 text-xs font-medium text-gray-300">
          {tableName}
        </span>
      )}
      <PaxMeta pax={guest.pax} />
    </button>
  );
}

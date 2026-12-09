'use client';

import type { Guest, TableWithMembers } from '@/lib/types';
import { SeatedGuestRow } from './SeatedGuestRow';
import { ChevronIcon, MoreIcon, PlusIcon } from './icons';

interface TableSectionProps {
  table: TableWithMembers;
  collapsed: boolean;
  onToggle: (id: number) => void;
  onOpenActions: (table: TableWithMembers) => void;
  onSeatGuests: (table: TableWithMembers) => void;
  onOpenGuestActions: (guest: Guest) => void;
  groupName: (guest: Guest) => string | undefined;
}

/** Occupancy reads as pax/capacity, and turns red only if it somehow exceeds. */
function Occupancy({ occupied, capacity }: { occupied: number; capacity: number }) {
  const full = occupied >= capacity;
  const over = occupied > capacity;

  return (
    <span
      className={`flex-shrink-0 rounded-full px-2.5 py-1 text-sm font-medium tabular-nums ${
        over
          ? 'bg-red-900/50 text-red-300'
          : full
            ? 'bg-emerald-900/50 text-emerald-300'
            : 'bg-gray-700 text-gray-300'
      }`}
    >
      {occupied}/{capacity}
    </span>
  );
}

export function TableSection({
  table,
  collapsed,
  onToggle,
  onOpenActions,
  onSeatGuests,
  onOpenGuestActions,
  groupName,
}: TableSectionProps) {
  return (
    <section className="mb-2.5 overflow-hidden rounded-2xl bg-gray-800 md:mb-0">
      <div className="flex min-h-[56px] items-center">
        <button
          type="button"
          onClick={() => onToggle(table.id)}
          aria-expanded={!collapsed}
          className="flex min-h-[56px] min-w-0 flex-1 items-center gap-2.5 pl-3 pr-2 text-left transition-colors hover:bg-gray-750 active:bg-gray-750"
        >
          <ChevronIcon
            className={`h-4 w-4 flex-shrink-0 text-gray-400 transition-transform ${
              collapsed ? '' : 'rotate-90'
            }`}
          />
          <span className="min-w-0 flex-1 truncate text-base font-semibold text-white">
            {table.name}
          </span>
          <Occupancy occupied={table.occupied} capacity={table.capacity} />
        </button>
        <button
          type="button"
          onClick={() => onOpenActions(table)}
          aria-label={`Aksi untuk ${table.name}`}
          className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-gray-700 hover:text-white active:bg-gray-700"
        >
          <MoreIcon className="h-5 w-5" />
        </button>
      </div>

      {!collapsed && (
        <div>
          {table.members.length === 0 ? (
            <p className="border-t border-gray-700/60 px-4 py-3 text-sm text-gray-500">
              Belum ada tamu di meja ini.
            </p>
          ) : (
            table.members.map(member => (
              <SeatedGuestRow
                key={member.id}
                guest={member}
                groupName={groupName(member)}
                onOpenActions={onOpenGuestActions}
              />
            ))
          )}

          <button
            type="button"
            onClick={() => onSeatGuests(table)}
            disabled={table.remaining === 0}
            className="flex min-h-11 w-full items-center gap-2 border-t border-gray-700/60 px-4 py-2.5 text-left text-sm font-medium text-emerald-400 transition-colors hover:bg-gray-700/40 active:bg-gray-700/60 disabled:text-gray-500 disabled:hover:bg-transparent"
          >
            <PlusIcon className="h-4 w-4 flex-shrink-0" />
            {table.remaining === 0
              ? 'Meja penuh'
              : `Tambah tamu · sisa ${table.remaining} kursi`}
          </button>
        </div>
      )}
    </section>
  );
}

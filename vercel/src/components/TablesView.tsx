'use client';

import { useState } from 'react';
import type { Guest, TableWithMembers } from '@/lib/types';
import type { InviterSectionModel } from '@/lib/guestTree';
import type { SeatingProgress, SeatTarget } from '@/lib/seating';
import { ChevronIcon } from './icons';
import { TableSection } from './TableSection';
import { UnseatedList } from './UnseatedList';

interface TablesViewProps {
  tables: TableWithMembers[];
  /** Seats across all of the event's tables, not just the visible ones. */
  capacity: number;
  progress: SeatingProgress;
  unseated: InviterSectionModel[];
  /** Most free seats at any one table, to disable entries that fit nowhere. */
  maxFree: number;
  searchQuery: string;
  isCollapsed: (id: number) => boolean;
  onToggle: (id: number) => void;
  onOpenTableActions: (table: TableWithMembers) => void;
  onSeatGuests: (table: TableWithMembers) => void;
  onOpenGuestActions: (guest: Guest) => void;
  onPickSeat: (target: SeatTarget) => void;
  groupName: (guest: Guest) => string | undefined;
  onCreateTable: () => void;
}

/**
 * The seating plan for one event. Seats belong to guests, not groups: any
 * guest can sit at any table, and a group is only a shortcut for seating its
 * unseated members together.
 *
 * Phones: summary, the unseated list folded, then the tables.
 * Wide screens: the unseated list is a sticky sidebar beside a grid of tables.
 */
export function TablesView({
  tables,
  capacity,
  progress,
  unseated,
  maxFree,
  searchQuery,
  isCollapsed,
  onToggle,
  onOpenTableActions,
  onSeatGuests,
  onOpenGuestActions,
  onPickSeat,
  groupName,
  onCreateTable,
}: TablesViewProps) {
  const [unseatedOpen, setUnseatedOpen] = useState(false);
  const isSearching = searchQuery.trim().length > 0;
  const showUnseated = unseatedOpen || isSearching;
  const shortfall = progress.totalPax - capacity;

  if (tables.length === 0 && !isSearching) {
    return (
      <div className="rounded-2xl bg-gray-800 px-6 py-14 text-center">
        <p className="text-gray-400">Belum ada meja.</p>
        <p className="mt-1 text-sm text-gray-500">Satu meja menampung 10 pax.</p>
        <button
          type="button"
          onClick={onCreateTable}
          className="mt-4 min-h-11 rounded-xl bg-emerald-600 px-5 font-medium text-white transition-colors hover:bg-emerald-500 active:bg-emerald-700"
        >
          Buat meja pertama
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="mb-3 flex flex-wrap items-baseline gap-x-4 gap-y-1 rounded-2xl bg-gray-800 px-4 py-3 text-sm text-gray-400">
        <span>
          <span className="text-lg font-bold tabular-nums text-emerald-400">{progress.seatedPax}</span>/
          {capacity} kursi terisi
        </span>
        <span>
          <span className="font-semibold tabular-nums text-white">{progress.unseatedPax}</span> pax belum
          dapat meja
        </span>
        {shortfall > 0 && (
          <span className="text-amber-400">
            Tamu {progress.totalPax} pax, kursi {capacity}: kurang {shortfall} kursi
          </span>
        )}
      </div>

      <div className="md:flex md:items-start md:gap-4">
        {progress.unseatedCount > 0 && (
          <aside className="mb-3 overflow-hidden rounded-2xl bg-gray-800 md:sticky md:top-[5.5rem] md:mb-0 md:max-h-[calc(100vh-6.5rem)] md:w-80 md:flex-shrink-0 md:overflow-y-auto lg:w-96">
            <button
              type="button"
              onClick={() => setUnseatedOpen(open => !open)}
              aria-expanded={showUnseated}
              className="flex min-h-[52px] w-full items-center gap-2.5 px-3 text-left transition-colors hover:bg-gray-750 active:bg-gray-750 md:pointer-events-none"
            >
              <ChevronIcon
                className={`h-4 w-4 flex-shrink-0 text-gray-400 transition-transform md:hidden ${
                  showUnseated ? 'rotate-90' : ''
                }`}
              />
              <span className="min-w-0 flex-1 truncate font-semibold text-white">Belum punya meja</span>
              <span className="flex-shrink-0 rounded-full bg-amber-900/40 px-2.5 py-1 text-sm font-medium tabular-nums text-amber-300">
                {progress.unseatedPax} pax
              </span>
            </button>
            <div className={`border-t border-gray-700/60 ${showUnseated ? '' : 'hidden md:block'}`}>
              <UnseatedList
                sections={unseated}
                onPick={onPickSeat}
                maxPax={maxFree}
                forceExpanded={isSearching}
              />
            </div>
          </aside>
        )}

        <div className="min-w-0 md:flex-1">
          <div className="md:grid md:grid-cols-[repeat(auto-fill,minmax(260px,1fr))] md:items-start md:gap-3">
            {tables.map(table => (
              <TableSection
                key={table.id}
                table={table}
                collapsed={isCollapsed(table.id)}
                onToggle={onToggle}
                onOpenActions={onOpenTableActions}
                onSeatGuests={onSeatGuests}
                onOpenGuestActions={onOpenGuestActions}
                groupName={groupName}
              />
            ))}
          </div>

          {tables.length === 0 && isSearching && (
            <p className="py-8 text-center text-gray-500">
              Tidak ada meja atau tamu duduk bernama “{searchQuery}”.
            </p>
          )}
        </div>
      </div>
    </>
  );
}

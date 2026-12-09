'use client';

import type { Guest, TableWithMembers } from '@/lib/types';
import { SeatedGuestRow } from './SeatedGuestRow';
import { TableSection } from './TableSection';

interface TablesViewProps {
  tables: TableWithMembers[];
  unseated: Guest[];
  unseatedPax: number;
  searchQuery: string;
  isCollapsed: (id: number) => boolean;
  onToggle: (id: number) => void;
  onOpenTableActions: (table: TableWithMembers) => void;
  onSeatGuests: (table: TableWithMembers) => void;
  onOpenGuestActions: (guest: Guest) => void;
  groupName: (guest: Guest) => string | undefined;
  onCreateTable: () => void;
}

export function TablesView({
  tables,
  unseated,
  unseatedPax,
  searchQuery,
  isCollapsed,
  onToggle,
  onOpenTableActions,
  onSeatGuests,
  onOpenGuestActions,
  groupName,
  onCreateTable,
}: TablesViewProps) {
  const isSearching = searchQuery.trim().length > 0;

  if (tables.length === 0 && !isSearching) {
    return (
      <div className="rounded-2xl bg-gray-800 px-6 py-14 text-center">
        <p className="text-gray-400">Belum ada meja.</p>
        <p className="mt-1 text-sm text-gray-500">
          Satu meja menampung 10 pax. Ketuk + untuk membuat Meja 1.
        </p>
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
      {/* Wide screens: tables tile across the page instead of one long column. */}
      <div className="md:grid md:grid-cols-[repeat(auto-fill,minmax(280px,1fr))] md:items-start md:gap-3">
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
          Tidak ada meja atau tamu bernama “{searchQuery}”.
        </p>
      )}

      {unseated.length > 0 && (
        <section className="mb-2.5 overflow-hidden rounded-2xl bg-gray-800 md:mt-3">
          <div className="flex min-h-[48px] items-center justify-between gap-3 bg-gray-850 px-4 py-2">
            <span className="text-xs font-medium uppercase tracking-wide text-gray-400">
              Belum punya meja
            </span>
            <span className="flex-shrink-0 rounded-full bg-amber-900/40 px-2.5 py-1 text-sm font-medium tabular-nums text-amber-300">
              {unseatedPax} pax
            </span>
          </div>
          {unseated.map(guest => (
            <SeatedGuestRow
              key={guest.id}
              guest={guest}
              groupName={groupName(guest)}
              onOpenActions={onOpenGuestActions}
              nested={false}
            />
          ))}
        </section>
      )}
    </>
  );
}

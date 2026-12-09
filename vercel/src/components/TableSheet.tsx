'use client';

import { useEffect, useState } from 'react';
import type { Guest, SeatResult, TableWithMembers } from '@/lib/types';
import type { InviterSectionModel } from '@/lib/guestTree';
import { guestTarget, type SeatTarget } from '@/lib/seating';
import { useRetained } from '@/hooks/useRetained';
import { BottomSheet } from './BottomSheet';
import { SearchIcon } from './icons';
import { UnseatedList } from './UnseatedList';
import { ErrorText } from './ui';

interface TableSheetProps {
  table: TableWithMembers | null;
  /** Builds the unseated tree for the sheet's own search box. */
  unseatedFor: (query: string) => InviterSectionModel[];
  onSeat: (tableId: number, guestIds: number[]) => Promise<SeatResult>;
  onUnseat: (guestIds: number[]) => Promise<void>;
  /** Hands a seated guest to the table picker to move them elsewhere. */
  onMove: (target: SeatTarget) => void;
  groupName: (guest: Guest) => string | undefined;
  onClose: () => void;
}

/**
 * One table: who sits there, and every unseated guest that still fits. A tap
 * on a guest, or on a group's "Semua", seats them at once — no checkboxes and
 * no confirm step. The server keeps the final say on capacity.
 *
 * Phones: one column. Wide screens: seated guests beside the add list.
 */
export function TableSheet({
  table,
  unseatedFor,
  onSeat,
  onUnseat,
  onMove,
  groupName,
  onClose,
}: TableSheetProps) {
  const shown = useRetained(table);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!table) return;
    setQuery('');
    setError('');
  }, [table?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!shown) return null;

  const free = shown.capacity - shown.occupied;

  const seat = async (target: SeatTarget) => {
    setError('');
    const result = await onSeat(shown.id, target.guestIds);
    if (!result.ok) {
      setError(
        `Tidak cukup kursi. ${shown.name} terisi ${result.occupied}/${result.capacity}, perlu ${result.incoming} kursi.`
      );
    }
  };

  return (
    <BottomSheet
      open={table !== null}
      onClose={onClose}
      size="wide"
      title={shown.name}
      subtitle={
        free >= 0
          ? `${shown.occupied}/${shown.capacity} kursi · ${free} kosong`
          : `${shown.occupied}/${shown.capacity} kursi · lebih ${-free}`
      }
    >
      <div className="pb-2 md:grid md:grid-cols-2 md:gap-6">
        <section className="mb-4 md:mb-0">
          <h3 className="mb-2 text-sm font-medium text-gray-400">Di meja ini</h3>
          {shown.members.length === 0 ? (
            <p className="rounded-xl bg-gray-750/40 px-3 py-4 text-center text-sm text-gray-500">
              Belum ada tamu.
            </p>
          ) : (
            <ul className="overflow-hidden rounded-xl bg-gray-750/40 md:max-h-[60vh] md:overflow-y-auto">
              {shown.members.map(guest => (
                <li
                  key={guest.id}
                  className="flex min-h-[52px] items-center border-t border-gray-700/60 first:border-t-0"
                >
                  <button
                    type="button"
                    onClick={() => onMove(guestTarget(guest))}
                    title="Pindah ke meja lain"
                    className="flex min-h-[52px] min-w-0 flex-1 items-center gap-3 py-1.5 pl-3 pr-2 text-left transition-colors hover:bg-gray-700/40 active:bg-gray-700/60"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-white">{guest.name}</span>
                      <span className="block truncate text-xs text-gray-400">
                        {groupName(guest) ?? 'Tanpa grup'} · {guest.invited_by}
                      </span>
                    </span>
                    <span className="flex-shrink-0 text-sm tabular-nums text-gray-400">
                      <span className="font-medium text-emerald-400">{guest.pax}</span> pax
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onUnseat([guest.id])}
                    aria-label={`Lepas ${guest.name} dari meja`}
                    title="Lepas dari meja"
                    className="mr-1 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-gray-700 hover:text-red-400 active:bg-gray-700"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} className="h-4 w-4" aria-hidden="true">
                      <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                    </svg>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-xs text-gray-500">Ketuk nama untuk pindah meja, ✕ untuk melepas.</p>
        </section>

        <section>
          <h3 className="mb-2 text-sm font-medium text-gray-400">
            {free > 0 ? `Tambah tamu · ${free} kursi kosong` : 'Tambah tamu'}
          </h3>
          {free > 0 ? (
            <>
              <div className="relative mb-2">
                <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
                <input
                  type="text"
                  inputMode="search"
                  placeholder="Cari tamu belum punya meja…"
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-gray-600 bg-gray-700 pl-9 pr-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <ErrorText>{error}</ErrorText>
              <div className="mt-2 overflow-hidden rounded-xl bg-gray-750/40 md:max-h-[55vh] md:overflow-y-auto">
                <UnseatedList
                  sections={unseatedFor(query)}
                  maxPax={free}
                  forceExpanded={query.trim().length > 0}
                  onPick={seat}
                />
              </div>
            </>
          ) : (
            <p className="rounded-xl bg-gray-750/40 px-3 py-4 text-center text-sm text-gray-500">
              Meja penuh. Lepas tamu dulu untuk menambah.
            </p>
          )}
        </section>
      </div>
    </BottomSheet>
  );
}

'use client';

import { useEffect, useMemo, useState } from 'react';
import type { GroupWithMembers, Guest, SeatResult, TableWithMembers } from '@/lib/types';
import { seatableGroups, sumPax, unseatedGuests } from '@/lib/seating';
import { useRetained } from '@/hooks/useRetained';
import { BottomSheet } from './BottomSheet';
import { SearchIcon } from './icons';
import { ErrorText, SheetButton } from './ui';

interface SeatGuestsSheetProps {
  table: TableWithMembers | null;
  guests: Guest[];
  groups: GroupWithMembers[];
  onClose: () => void;
  onSeat: (tableId: number, guestIds: number[]) => Promise<SeatResult>;
  groupName: (guest: Guest) => string | undefined;
}

/**
 * Fills one table. Selection is counted in pax against the remaining seats, so
 * a 2-pax invitation takes two of them, and the confirm button stays disabled
 * while the selection would overfill the table.
 */
export function SeatGuestsSheet({
  table,
  guests,
  groups,
  onClose,
  onSeat,
  groupName,
}: SeatGuestsSheetProps) {
  const shown = useRetained(table);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!table) return;
    setSelected(new Set());
    setQuery('');
    setError('');
  }, [table]);

  const available = useMemo(() => {
    const pool = unseatedGuests(guests);
    const needle = query.toLowerCase().trim();
    return needle ? pool.filter(g => g.name.toLowerCase().includes(needle)) : pool;
  }, [guests, query]);

  const selectedGuests = useMemo(
    () => guests.filter(g => selected.has(g.id)),
    [guests, selected]
  );
  const selectedPax = sumPax(selectedGuests);

  if (!shown) return null;

  const remaining = shown.remaining;
  const left = remaining - selectedPax;
  const overCapacity = left < 0;

  const groupShortcuts = seatableGroups(groups, remaining, query);

  const toggle = (guest: Guest) =>
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(guest.id)) {
        next.delete(guest.id);
      } else {
        next.add(guest.id);
      }
      return next;
    });

  const selectGroup = (members: Guest[]) =>
    setSelected(prev => {
      const next = new Set(prev);
      const allIn = members.every(m => next.has(m.id));
      members.forEach(m => (allIn ? next.delete(m.id) : next.add(m.id)));
      return next;
    });

  const seat = async () => {
    if (selected.size === 0) return;
    setSaving(true);
    const result = await onSeat(shown.id, Array.from(selected));
    setSaving(false);

    if (!result.ok) {
      setError(
        `Tidak cukup kursi. ${shown.name} terisi ${result.occupied}/${result.capacity}, ` +
          `perlu ${result.incoming} kursi lagi.`
      );
      return;
    }
    onClose();
  };

  return (
    <BottomSheet
      open={table !== null}
      onClose={onClose}
      title={`Dudukkan di ${shown.name}`}
      subtitle={`Terisi ${shown.occupied}/${shown.capacity} · sisa ${remaining} kursi`}
    >
      <div className="space-y-3 pb-2">
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
          <input
            type="text"
            inputMode="search"
            placeholder="Cari nama atau grup…"
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="min-h-11 w-full rounded-xl border border-gray-600 bg-gray-700 pl-9 pr-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        {groupShortcuts.length > 0 && (
          <div>
            <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-gray-500">
              Grup — pilih sekaligus
            </span>
            <div className="flex flex-wrap gap-2">
              {groupShortcuts.map(group => {
                const allIn = group.members.every(m => selected.has(m.id));
                return (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => selectGroup(group.members)}
                    disabled={!group.fits && !allIn}
                    className={`min-h-11 rounded-xl px-3 py-2 text-sm font-medium transition-colors disabled:opacity-40 ${
                      allIn ? 'bg-emerald-600 text-white' : 'bg-gray-700 text-gray-200 hover:bg-gray-600 active:bg-gray-600'
                    }`}
                  >
                    {group.name}
                    <span className={allIn ? 'text-emerald-100' : 'text-gray-400'}>
                      {' '}
                      {group.pax}p
                      {!group.fits && !allIn ? ' · tidak cukup' : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-gray-500">
            Belum punya meja
          </span>
          {available.length === 0 ? (
            <p className="py-3 text-sm text-gray-500">
              {query ? `Tidak ada tamu bernama “${query}”.` : 'Semua tamu sudah punya meja.'}
            </p>
          ) : (
            <div className="max-h-72 divide-y divide-gray-700/60 overflow-y-auto rounded-xl bg-gray-750/40">
              {available.map(guest => {
                const isSelected = selected.has(guest.id);
                return (
                  <button
                    key={guest.id}
                    type="button"
                    onClick={() => toggle(guest)}
                    className={`flex w-full items-start gap-3 px-3 py-2.5 text-left transition-colors hover:bg-gray-700/60 active:bg-gray-700 ${
                      isSelected ? 'bg-emerald-950/40' : ''
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded border-2 ${
                        isSelected ? 'border-emerald-500 bg-emerald-500' : 'border-gray-500'
                      }`}
                    >
                      {isSelected && (
                        <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={3} className="h-3.5 w-3.5">
                          <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-white">{guest.name}</span>
                      <span className="mt-0.5 block truncate text-xs text-gray-400">
                        {groupName(guest) ?? 'Tanpa grup'} · {guest.invited_by}
                      </span>
                    </span>
                    <span className="mt-0.5 flex-shrink-0 text-sm tabular-nums text-gray-400">
                      {guest.pax} pax
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <ErrorText>{error}</ErrorText>

        <div className="sticky bottom-0 -mx-4 border-t border-gray-700 bg-gray-800 px-4 pt-3">
          <p className={`mb-2 text-sm ${overCapacity ? 'text-red-400' : 'text-gray-400'}`}>
            {selected.size} dipilih · {selectedPax} pax ·{' '}
            {overCapacity ? `kelebihan ${-left} kursi` : `sisa ${left} kursi`}
          </p>
          <div className="flex gap-2">
            <SheetButton
              variant="primary"
              className="flex-1"
              onClick={seat}
              disabled={saving || selected.size === 0 || overCapacity}
            >
              Dudukkan
            </SheetButton>
            <SheetButton variant="neutral" className="flex-1" onClick={onClose}>
              Batal
            </SheetButton>
          </div>
        </div>
      </div>
    </BottomSheet>
  );
}

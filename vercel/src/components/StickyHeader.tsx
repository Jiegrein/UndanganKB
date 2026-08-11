'use client';

import { SearchIcon } from './icons';

export type Tab = 'guests' | 'tables';

interface StickyHeaderProps {
  tab: Tab;
  onTabChange: (tab: Tab) => void;
  totalPax: number;
  seatedPax: number;
  unseatedPax: number;
  guestCount: number;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectionMode: boolean;
  onToggleSelectionMode: () => void;
  canSelect: boolean;
}

const TABS: { id: Tab; label: string }[] = [
  { id: 'guests', label: 'Tamu' },
  { id: 'tables', label: 'Meja' },
];

/**
 * Pinned so the running totals, search and tab switch stay reachable at any
 * scroll depth. The right-hand figure follows the active tab: overall pax on
 * the guest list, seating progress on the tables.
 */
export function StickyHeader({
  tab,
  onTabChange,
  totalPax,
  seatedPax,
  unseatedPax,
  guestCount,
  searchQuery,
  onSearchChange,
  selectionMode,
  onToggleSelectionMode,
  canSelect,
}: StickyHeaderProps) {
  return (
    <header
      className="sticky top-0 z-30 -mx-3 mb-3 border-b border-gray-800 bg-gray-900/95 px-3 pb-3 backdrop-blur"
      style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
    >
      <h1 className="sr-only">Daftar Undangan</h1>

      <div className="flex items-center justify-between gap-3 pb-2.5">
        <div
          role="tablist"
          aria-label="Tampilan"
          className="flex flex-shrink-0 gap-1 rounded-xl bg-gray-800 p-1"
        >
          {TABS.map(item => (
            <button
              key={item.id}
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => onTabChange(item.id)}
              className={`min-h-9 rounded-lg px-4 text-sm font-medium transition-colors ${
                tab === item.id ? 'bg-gray-700 text-white' : 'text-gray-400 active:text-gray-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <span className="min-w-0 truncate text-right text-sm text-gray-400">
          {tab === 'guests' ? (
            <>
              <span className="text-xl font-bold tabular-nums text-emerald-400">{totalPax}</span> pax
            </>
          ) : (
            <>
              <span className="text-xl font-bold tabular-nums text-emerald-400">{seatedPax}</span>
              <span className="tabular-nums">/{totalPax}</span> duduk
            </>
          )}
        </span>
      </div>

      {guestCount > 0 && (
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
            <input
              type="text"
              inputMode="search"
              placeholder={tab === 'guests' ? 'Cari nama…' : 'Cari nama atau meja…'}
              value={searchQuery}
              onChange={e => onSearchChange(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-gray-700 bg-gray-800 pl-9 pr-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {tab === 'guests'
            ? canSelect && (
                <button
                  type="button"
                  onClick={onToggleSelectionMode}
                  className={`min-h-11 flex-shrink-0 rounded-xl px-4 font-medium text-white transition-colors ${
                    selectionMode
                      ? 'bg-gray-600 active:bg-gray-500'
                      : 'bg-purple-600 active:bg-purple-700'
                  }`}
                >
                  {selectionMode ? 'Batal' : 'Pilih'}
                </button>
              )
            : unseatedPax > 0 && (
                <span className="flex min-h-11 flex-shrink-0 items-center rounded-xl bg-amber-900/40 px-3 text-sm font-medium tabular-nums text-amber-300">
                  {unseatedPax} blm duduk
                </span>
              )}
        </div>
      )}
    </header>
  );
}

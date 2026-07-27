'use client';

import { SearchIcon } from './icons';

interface StickyHeaderProps {
  totalPax: number;
  guestCount: number;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectionMode: boolean;
  onToggleSelectionMode: () => void;
  canSelect: boolean;
}

/**
 * Pinned so the running pax total and search stay reachable at any scroll
 * depth — previously both scrolled away after a screen or two.
 */
export function StickyHeader({
  totalPax,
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
      <div className="flex items-baseline justify-between gap-3 pb-2.5">
        <h1 className="truncate text-lg font-bold text-white">Daftar Undangan</h1>
        <span className="flex-shrink-0 text-sm text-gray-400">
          <span className="text-xl font-bold tabular-nums text-emerald-400">{totalPax}</span> pax
        </span>
      </div>

      {guestCount > 0 && (
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
            <input
              type="text"
              inputMode="search"
              placeholder="Cari nama…"
              value={searchQuery}
              onChange={e => onSearchChange(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-gray-700 bg-gray-800 pl-9 pr-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          {canSelect && (
            <button
              type="button"
              onClick={onToggleSelectionMode}
              className={`min-h-11 flex-shrink-0 rounded-xl px-4 font-medium text-white transition-colors ${
                selectionMode ? 'bg-gray-600 active:bg-gray-500' : 'bg-purple-600 active:bg-purple-700'
              }`}
            >
              {selectionMode ? 'Batal' : 'Pilih'}
            </button>
          )}
        </div>
      )}
    </header>
  );
}

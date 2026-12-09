'use client';

import { EVENTS, type EventId } from '@/lib/events';
import { PlusIcon, SearchIcon } from './icons';

export type Tab = 'guests' | 'tables';

export const isTab = (value: unknown): value is Tab => value === 'guests' || value === 'tables';

interface StickyHeaderProps {
  event: EventId;
  onEventChange: (event: EventId) => void;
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
  /** Desktop-only inline add button; phones use the floating button instead. */
  onAdd: () => void;
}

const TABS: readonly { id: Tab; label: string }[] = [
  { id: 'guests', label: 'Tamu' },
  { id: 'tables', label: 'Meja' },
];

/**
 * Pinned so the running totals, search and tab switch stay reachable at any
 * scroll depth. The headline figure follows the active tab: overall pax on
 * the guest list, seating progress on the tables.
 */
export function StickyHeader({
  event,
  onEventChange,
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
  onAdd,
}: StickyHeaderProps) {
  return (
    <header
      className="sticky top-0 z-30 -mx-3 mb-3 border-b border-gray-800 bg-gray-900/95 px-3 pb-3 backdrop-blur md:-mx-6 md:mb-4 md:px-6 md:pb-4"
      style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
    >
      {/* Stacked on phones. On wider screens one row of three equal-weight
          slots — title | tabs | controls — so the tabs sit dead centre. */}
      <div className="md:grid md:grid-cols-[1fr_auto_1fr] md:items-center md:gap-6">
        <div className="flex min-w-0 items-center justify-between gap-3 pb-2.5 md:justify-start md:gap-4 md:pb-0">
          <h1 className="truncate text-lg font-bold text-white md:text-xl">Daftar Undangan</h1>
          <span className="flex-shrink-0 text-sm text-gray-400">
            {tab === 'guests' ? (
              <>
                <span className="text-xl font-bold tabular-nums text-emerald-400">{totalPax}</span> pax
                {guestCount > 0 && <span className="hidden md:inline"> · {guestCount} tamu</span>}
              </>
            ) : (
              <>
                <span className="text-xl font-bold tabular-nums text-emerald-400">{seatedPax}</span>
                <span className="tabular-nums">/{totalPax}</span> duduk
              </>
            )}
          </span>
        </div>

        <div className="mb-2.5 flex gap-2 md:mb-0">
          <SegmentedControl label="Acara" options={EVENTS} value={event} onChange={onEventChange} />
          <SegmentedControl label="Tampilan" options={TABS} value={tab} onChange={onTabChange} />
        </div>

        <div className="flex gap-2 md:w-full md:max-w-[32rem] md:justify-self-end">
          {guestCount > 0 && (
            <>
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
                          ? 'bg-gray-600 hover:bg-gray-500 active:bg-gray-500'
                          : 'bg-purple-600 hover:bg-purple-500 active:bg-purple-700'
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
            </>
          )}
          <button
            type="button"
            onClick={onAdd}
            className="hidden min-h-11 flex-shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 font-medium text-white transition-colors hover:bg-emerald-500 active:bg-emerald-700 md:ml-auto md:flex"
          >
            <PlusIcon className="h-5 w-5" />
            {tab === 'guests' ? 'Tamu' : 'Meja'}
          </button>
        </div>
      </div>
    </header>
  );
}

/** A small row of mutually exclusive tabs: the event switch and the view switch. */
function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { id: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="tablist" aria-label={label} className="flex flex-1 gap-1 rounded-xl bg-gray-800 p-1 md:flex-none">
      {options.map(option => {
        const active = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.id)}
            className={`min-h-10 flex-1 rounded-lg px-3 text-sm font-semibold transition-colors md:min-h-9 md:flex-none md:px-4 ${
              active
                ? 'bg-emerald-600 text-white'
                : 'text-gray-400 hover:bg-gray-700 hover:text-white active:bg-gray-700'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

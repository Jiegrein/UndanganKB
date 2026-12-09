'use client';

import type { TableWithMembers } from '@/lib/types';

interface TablePickerProps {
  tables: TableWithMembers[];
  /** The table the guest currently sits at, if any. */
  value: number | null;
  /** Pax that must fit, so tables without room can be shown as unavailable. */
  needed: number;
  onChange: (tableId: number | null) => void;
  label?: string;
  /** Offer "Tanpa meja" to take a seated guest off their table. */
  allowUnseat?: boolean;
}

/** "Meja 12" shows as "12" in the grid; custom names such as "VIP" stay as they are. */
const shortName = (name: string) => /^Meja\s+(\d+)$/i.exec(name.trim())?.[1] ?? name;

/**
 * Tables as a compact grid, so thirty of them fit on one phone screen. A table
 * without enough free seats is shown but disabled, which reads better than
 * hiding it — you can see it is full.
 */
export function TablePicker({
  tables,
  value,
  needed,
  onChange,
  label = 'Meja',
  allowUnseat = true,
}: TablePickerProps) {
  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium text-gray-400">{label}</span>
      {tables.length === 0 ? (
        <p className="py-2 text-xs text-gray-500">Belum ada meja. Buat meja dulu di tab Meja.</p>
      ) : (
        <div className="grid grid-cols-5 gap-2">
          {tables.map(table => {
            const current = table.id === value;
            const fits = current || table.remaining >= needed;
            return (
              <button
                key={table.id}
                type="button"
                onClick={() => onChange(table.id)}
                disabled={current || !fits}
                title={table.name}
                className={`flex min-h-14 min-w-0 flex-col items-center justify-center rounded-xl px-1 py-2 transition-colors ${
                  current
                    ? 'bg-emerald-600 text-white'
                    : 'bg-gray-700 text-white hover:bg-gray-600 active:bg-gray-600 disabled:bg-gray-800 disabled:text-gray-600'
                }`}
              >
                <span className="max-w-full truncate text-base font-semibold">{shortName(table.name)}</span>
                <span className="text-[11px] tabular-nums opacity-80">
                  {current ? 'di sini' : table.remaining > 0 ? `${table.remaining} kosong` : 'penuh'}
                </span>
              </button>
            );
          })}
        </div>
      )}
      {allowUnseat && value !== null && (
        <button
          type="button"
          onClick={() => onChange(null)}
          className="mt-3 flex min-h-11 w-full items-center justify-center rounded-xl bg-gray-700 px-3.5 py-2.5 font-medium text-gray-200 transition-colors hover:bg-gray-600 active:bg-gray-600"
        >
          Tanpa meja
        </button>
      )}
    </div>
  );
}

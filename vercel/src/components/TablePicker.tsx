'use client';

import type { TableWithMembers } from '@/lib/types';

interface TablePickerProps {
  tables: TableWithMembers[];
  /** The table the guest currently sits at, if any. */
  value: number | null;
  /** Pax the guest needs, so tables without room can be shown as unavailable. */
  needed: number;
  onChange: (tableId: number | null) => void;
  label?: string;
}

/**
 * Tables a guest can move to. A table without enough remaining seats is shown
 * but disabled, which reads better than hiding it — you can see it is full.
 */
export function TablePicker({
  tables,
  value,
  needed,
  onChange,
  label = 'Meja',
}: TablePickerProps) {
  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium text-gray-400">{label}</span>
      <div className="max-h-64 space-y-1.5 overflow-y-auto">
        <button
          type="button"
          onClick={() => onChange(null)}
          className={`flex min-h-11 w-full items-center rounded-xl px-3.5 py-2.5 text-left transition-colors ${
            value === null ? 'bg-emerald-600 text-white' : 'bg-gray-700 text-gray-200 hover:bg-gray-600 active:bg-gray-600'
          }`}
        >
          <span className="min-w-0 flex-1 truncate font-medium">Tanpa meja</span>
        </button>

        {tables.map(table => {
          const current = table.id === value;
          const fits = current || table.remaining >= needed;
          return (
            <button
              key={table.id}
              type="button"
              onClick={() => onChange(table.id)}
              disabled={!fits}
              className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors disabled:opacity-40 ${
                current ? 'bg-emerald-600 text-white' : 'bg-gray-700 text-gray-200 hover:bg-gray-600 active:bg-gray-600'
              }`}
            >
              <span className="min-w-0 flex-1 truncate font-medium">{table.name}</span>
              <span className="flex-shrink-0 text-xs tabular-nums opacity-75">
                {table.occupied}/{table.capacity}
                {!fits ? ' · penuh' : ''}
              </span>
            </button>
          );
        })}

        {tables.length === 0 && (
          <p className="py-2 text-xs text-gray-500">Belum ada meja. Buat meja dulu di tab Meja.</p>
        )}
      </div>
    </div>
  );
}

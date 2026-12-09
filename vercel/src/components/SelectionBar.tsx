'use client';

interface SelectionBarProps {
  count: number;
  hasGroups: boolean;
  onCreateGroup: () => void;
  onAddToGroup: () => void;
}

/** Full-width and wrapping, so three controls cannot overflow a 360px screen. */
export function SelectionBar({ count, hasGroups, onCreateGroup, onAddToGroup }: SelectionBarProps) {
  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-700 bg-gray-850/95 px-3 pt-3 backdrop-blur"
      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
    >
      <div className="mx-auto flex max-w-xl flex-wrap md:max-w-none md:px-3 items-center gap-2">
        <span className="min-h-11 flex flex-shrink-0 items-center text-sm font-medium text-white">
          {count} dipilih
        </span>
        <div className="flex min-w-0 flex-1 flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={onCreateGroup}
            className="min-h-11 rounded-xl bg-emerald-600 px-4 font-medium text-white transition-colors hover:bg-emerald-500 active:bg-emerald-700"
          >
            Buat Grup
          </button>
          {hasGroups && (
            <button
              type="button"
              onClick={onAddToGroup}
              className="min-h-11 rounded-xl bg-blue-600 px-4 font-medium text-white transition-colors hover:bg-blue-500 active:bg-blue-700"
            >
              Ke Grup
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

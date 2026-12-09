'use client';

import { PlusIcon } from './icons';

/** Primary add affordance on phones, parked within thumb reach; wide screens use the header button. */
export function Fab({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="fixed right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-950/50 transition-colors active:bg-emerald-700 md:hidden"
      style={{ bottom: 'max(1.25rem, calc(env(safe-area-inset-bottom) + 0.75rem))' }}
    >
      <PlusIcon className="h-7 w-7" />
    </button>
  );
}

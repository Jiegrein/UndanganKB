'use client';

import { forwardRef, useEffect, useState } from 'react';

/** Every interactive element clears the 44px touch-target minimum. */
const TAP = 'min-h-11';

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement>;

const VARIANTS = {
  primary: 'bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white',
  secondary: 'bg-gray-700 hover:bg-gray-600 active:bg-gray-600 text-white',
  neutral: 'bg-gray-600 hover:bg-gray-500 active:bg-gray-500 text-white',
  danger: 'bg-red-600 hover:bg-red-500 active:bg-red-700 text-white',
} as const;

interface SheetButtonProps extends ButtonProps {
  variant?: keyof typeof VARIANTS;
}

export function SheetButton({ variant = 'secondary', className = '', ...props }: SheetButtonProps) {
  return (
    <button
      {...props}
      className={`${TAP} rounded-xl px-4 py-3 font-medium transition-colors disabled:bg-gray-600 disabled:text-gray-400 ${VARIANTS[variant]} ${className}`}
    />
  );
}

/** A full-width sheet row: icon on the left, label filling the rest. */
export function SheetAction({
  icon,
  label,
  hint,
  tone = 'default',
  ...props
}: ButtonProps & { icon: React.ReactNode; label: string; hint?: string; tone?: 'default' | 'danger' }) {
  const text = tone === 'danger' ? 'text-red-400' : 'text-white';
  return (
    <button
      {...props}
      className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-gray-700/60 active:bg-gray-700 ${TAP}`}
    >
      <span className={`flex h-6 w-6 flex-shrink-0 items-center justify-center ${text}`}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className={`block font-medium ${text}`}>{label}</span>
        {hint && <span className="block text-xs text-gray-400">{hint}</span>}
      </span>
    </button>
  );
}

export const TextField = forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & { label?: string }
>(function TextField({ label, className = '', ...props }, ref) {
  return (
    <label className="block">
      {label && <span className="mb-1.5 block text-sm font-medium text-gray-400">{label}</span>}
      <input
        {...props}
        ref={ref}
        className={`w-full rounded-xl border border-gray-600 bg-gray-700 px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 ${TAP} ${className}`}
      />
    </label>
  );
});

/** Tap chips instead of a native select — easier to hit, no picker overlay. */
export function ChipGroup<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string; hint?: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium text-gray-400">{label}</span>
      <div className="flex flex-wrap gap-2">
        {options.map(option => {
          const selected = option.value === value;
          return (
            <button
              key={String(option.value)}
              type="button"
              onClick={() => onChange(option.value)}
              aria-pressed={selected}
              className={`${TAP} rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
                selected
                  ? 'bg-emerald-600 text-white'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600 active:bg-gray-600'
              }`}
            >
              {option.label}
              {option.hint && (
                <span className={selected ? 'text-emerald-100' : 'text-gray-500'}> {option.hint}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Destructive actions take two taps: the first swaps in a confirm label, the
 * second fires. Auto-reverts so a stray tap cannot arm it indefinitely.
 */
export function ConfirmAction({
  icon,
  label,
  confirmLabel,
  hint,
  onConfirm,
}: {
  icon: React.ReactNode;
  label: string;
  confirmLabel: string;
  hint?: string;
  onConfirm: () => void;
}) {
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const timer = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(timer);
  }, [armed]);

  if (!armed) {
    return (
      <SheetAction
        icon={icon}
        label={label}
        hint={hint}
        tone="danger"
        onClick={() => setArmed(true)}
      />
    );
  }

  return (
    <div className="flex gap-2 py-1">
      <SheetButton variant="danger" className="flex-1" onClick={onConfirm}>
        {confirmLabel}
      </SheetButton>
      <SheetButton variant="neutral" className="flex-1" onClick={() => setArmed(false)}>
        Batal
      </SheetButton>
    </div>
  );
}

export function ErrorText({ children }: { children: React.ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="mt-3 rounded-xl bg-red-950/60 px-3 py-2 text-sm text-red-300">
      {children}
    </p>
  );
}

/** Right-aligned pax figure; tabular digits keep the column straight. */
export function PaxMeta({ count, pax }: { count?: number; pax: number }) {
  return (
    <span className="flex-shrink-0 text-sm tabular-nums text-gray-400">
      {count !== undefined && <span className="text-gray-500">{count} · </span>}
      <span className="font-medium text-emerald-400">{pax}</span> pax
    </span>
  );
}

/** The inviter's remaining pax quota, shown under the inviter chips; nothing when uncapped. */
export function PaxQuota({
  inviter,
  remaining,
  pax,
}: {
  inviter: string;
  remaining: number | null;
  pax: number;
}) {
  if (remaining === null) return null;
  const fits = pax <= remaining;
  return (
    <p className={`text-xs ${fits ? 'text-gray-400' : 'text-amber-400'}`}>
      Sisa kuota {inviter}: {remaining} pax{fits ? '' : ` — tamu ini ${pax} pax`}
    </p>
  );
}

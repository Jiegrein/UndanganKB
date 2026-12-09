'use client';

import { useEffect, useState } from 'react';

const TRANSITION_MS = 220;

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  /** `wide` gives desktop room for two columns; phones are full width either way. */
  size?: 'default' | 'wide';
  children: React.ReactNode;
}

/**
 * The one modal primitive in the app: a slide-up sheet anchored to the bottom
 * of the viewport, so its content sits within thumb reach. Closes on backdrop
 * tap and Escape, locks background scroll, and respects the home-bar inset.
 * On wider screens the same panel becomes a centred dialog, since a sheet
 * stretched across a desktop monitor is a long reach for the pointer.
 */
export function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  size = 'default',
  children,
}: BottomSheetProps) {
  const [mounted, setMounted] = useState(open);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    if (open) {
      setMounted(true);
      const frame = requestAnimationFrame(() => setEntered(true));
      return () => cancelAnimationFrame(frame);
    }
    setEntered(false);
    const timer = setTimeout(() => setMounted(false), TRANSITION_MS);
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!mounted) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center md:justify-center md:p-6"
      role="dialog" aria-modal="true" aria-label={title}>
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-black/60 transition-opacity duration-200 ${
          entered ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <div
        className={`relative max-h-[85vh] w-full overflow-y-auto rounded-t-2xl bg-gray-800 shadow-2xl transition duration-200 ease-out md:rounded-2xl md:pb-4 ${
          size === 'wide' ? 'md:max-w-4xl' : 'md:max-w-md'
        } ${
          entered ? 'translate-y-0 md:opacity-100' : 'translate-y-full md:translate-y-4 md:opacity-0'
        }`}
        style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
      >
        <div className="flex justify-center pt-3 md:hidden">
          <div className="h-1.5 w-10 rounded-full bg-gray-600" />
        </div>
        <div className="px-4 pt-3 pb-1 md:px-5 md:pt-5">
          <h2 className="text-lg font-semibold text-white break-words">{title}</h2>
          {subtitle && <p className="mt-0.5 text-sm text-gray-400">{subtitle}</p>}
        </div>
        <div className="px-4 pt-2 md:px-5">{children}</div>
      </div>
    </div>
  );
}

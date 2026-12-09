'use client';

import { useDraggable } from '@dnd-kit/core';
import type { SeatTarget } from '@/lib/seating';

/** What a drop zone carries, read back in the board's drop handler. */
export type SeatDropData = { kind: 'table'; tableId: number; name: string } | { kind: 'unseated' };

interface DraggableSeatProps {
  /** Unique across the board: `guest-<id>` or `group-<id>`. */
  id: string;
  target: SeatTarget;
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
}

/**
 * Makes a guest or group row draggable onto a table. Only the pointer
 * listeners are attached — the row's own button keeps its click behaviour and
 * its role, and the sensors' distance/long-press thresholds tell a tap from a
 * drag. Text selection and the iOS long-press callout are suppressed so a hold
 * starts a drag instead.
 */
export function DraggableSeat({ id, target, disabled = false, className = '', children }: DraggableSeatProps) {
  const { setNodeRef, listeners, isDragging } = useDraggable({ id, data: target, disabled });

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      className={`touch-manipulation select-none [-webkit-touch-callout:none] ${
        isDragging ? 'opacity-40' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}

/** Same layout as DraggableSeat, for lists rendered outside a drag board. */
export function StaticSeat({ className = '', children }: Omit<DraggableSeatProps, 'id' | 'target' | 'disabled'>) {
  return <div className={className}>{children}</div>;
}

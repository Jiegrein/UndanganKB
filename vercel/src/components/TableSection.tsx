'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Guest, TableWithMembers } from '@/lib/types';
import { guestTarget, type SeatTarget } from '@/lib/seating';
import { DraggableSeat, type SeatDropData } from './DraggableSeat';
import { SeatedGuestRow } from './SeatedGuestRow';
import { ChevronIcon, GripIcon, MoreIcon, PlusIcon } from './icons';

interface TableSectionProps {
  table: TableWithMembers;
  collapsed: boolean;
  onToggle: (id: number) => void;
  onOpenActions: (table: TableWithMembers) => void;
  onOpenTable: (table: TableWithMembers) => void;
  onOpenGuestActions: (guest: Guest) => void;
  groupName: (guest: Guest) => string | undefined;
  /** What is being dragged right now, to colour this table as a drop target. */
  dragging: SeatTarget | null;
  /** Whether the grip may reorder tables; off while a search filters the list. */
  sortable: boolean;
}

/** Occupancy reads as pax/capacity, and turns red only if it somehow exceeds. */
function Occupancy({ occupied, capacity }: { occupied: number; capacity: number }) {
  const full = occupied >= capacity;
  const over = occupied > capacity;

  return (
    <span
      className={`flex-shrink-0 rounded-full px-2.5 py-1 text-sm font-medium tabular-nums ${
        over
          ? 'bg-red-900/50 text-red-300'
          : full
            ? 'bg-emerald-900/50 text-emerald-300'
            : 'bg-gray-700 text-gray-300'
      }`}
    >
      {occupied}/{capacity}
    </span>
  );
}

export function TableSection({
  table,
  collapsed,
  onToggle,
  onOpenActions,
  onOpenTable,
  onOpenGuestActions,
  groupName,
  dragging,
  sortable,
}: TableSectionProps) {
  // One dnd-kit node serves both jobs: a drop zone for guests, and a sortable
  // item moved by its grip. The board's collision detection keeps them apart.
  const dropData: SeatDropData = { kind: 'table', tableId: table.id, name: table.name };
  const {
    setNodeRef,
    setActivatorNodeRef,
    listeners,
    isOver,
    isDragging,
    transform,
    transition,
  } = useSortable({
    id: `table-${table.id}`,
    data: dropData,
    disabled: { draggable: !sortable, droppable: false },
  });

  const fits = dragging !== null && (dragging.tableId === table.id || table.remaining >= dragging.pax);
  const dropRing = !dragging
    ? ''
    : isOver
      ? fits
        ? 'ring-2 ring-emerald-500'
        : 'ring-2 ring-red-500'
      : fits
        ? 'ring-1 ring-gray-600'
        : 'opacity-60';

  return (
    <section
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`mb-2.5 overflow-hidden rounded-2xl bg-gray-800 md:mb-0 ${dropRing} ${
        isDragging ? 'relative z-10 opacity-40' : ''
      }`}
    >
      <div className="flex min-h-[56px] items-center">
        {sortable && (
          <button
            type="button"
            ref={setActivatorNodeRef}
            {...listeners}
            aria-label={`Geser urutan ${table.name}`}
            title="Geser untuk mengubah urutan meja"
            className="flex h-11 w-8 flex-shrink-0 cursor-grab touch-manipulation select-none items-center justify-center text-gray-500 transition-colors [-webkit-touch-callout:none] hover:text-gray-300 active:cursor-grabbing"
          >
            <GripIcon className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          onClick={() => onToggle(table.id)}
          aria-expanded={!collapsed}
          className={`flex min-h-[56px] min-w-0 flex-1 items-center gap-2.5 pr-2 text-left ${sortable ? 'pl-0' : 'pl-3'} transition-colors hover:bg-gray-750 active:bg-gray-750`}
        >
          <ChevronIcon
            className={`h-4 w-4 flex-shrink-0 text-gray-400 transition-transform ${
              collapsed ? '' : 'rotate-90'
            }`}
          />
          <span className="min-w-0 flex-1 truncate text-base font-semibold text-white">
            {table.name}
          </span>
          <Occupancy occupied={table.occupied} capacity={table.capacity} />
        </button>
        <button
          type="button"
          onClick={() => onOpenActions(table)}
          aria-label={`Aksi untuk ${table.name}`}
          className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-gray-700 hover:text-white active:bg-gray-700"
        >
          <MoreIcon className="h-5 w-5" />
        </button>
      </div>

      {!collapsed && (
        <div>
          {table.members.length === 0 ? (
            <p className="border-t border-gray-700/60 px-4 py-3 text-sm text-gray-500">
              Belum ada tamu di meja ini.
            </p>
          ) : (
            table.members.map(member => (
              <DraggableSeat key={member.id} id={`guest-${member.id}`} target={guestTarget(member)}>
                <SeatedGuestRow
                  guest={member}
                  groupName={groupName(member)}
                  onOpenActions={onOpenGuestActions}
                />
              </DraggableSeat>
            ))
          )}

          <button
            type="button"
            onClick={() => onOpenTable(table)}
            className="flex min-h-11 w-full items-center gap-2 border-t border-gray-700/60 px-4 py-2.5 text-left text-sm font-medium text-emerald-400 transition-colors hover:bg-gray-700/40 active:bg-gray-700/60"
          >
            <PlusIcon className="h-4 w-4 flex-shrink-0" />
            {table.remaining === 0 ? 'Atur meja · penuh' : `Tambah tamu · sisa ${table.remaining} kursi`}
          </button>
        </div>
      )}
    </section>
  );
}

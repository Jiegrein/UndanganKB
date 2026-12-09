'use client';

import { useEffect, useState } from 'react';
import {
  closestCenter,
  DndContext,
  DragOverlay,
  MouseSensor,
  pointerWithin,
  rectIntersection,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { arrayMove, rectSortingStrategy, SortableContext } from '@dnd-kit/sortable';
import type { Guest, SeatResult, TableWithMembers } from '@/lib/types';
import type { InviterSectionModel } from '@/lib/guestTree';
import type { SeatingProgress, SeatTarget } from '@/lib/seating';
import type { SeatDropData } from './DraggableSeat';
import { ChevronIcon } from './icons';
import { TableSection } from './TableSection';
import { UnseatedList } from './UnseatedList';

interface TablesViewProps {
  tables: TableWithMembers[];
  /** Seats across all of the event's tables, not just the visible ones. */
  capacity: number;
  progress: SeatingProgress;
  unseated: InviterSectionModel[];
  /** Most free seats at any one table, to disable entries that fit nowhere. */
  maxFree: number;
  searchQuery: string;
  isCollapsed: (id: number) => boolean;
  onToggle: (id: number) => void;
  onOpenTableActions: (table: TableWithMembers) => void;
  onOpenTable: (table: TableWithMembers) => void;
  onOpenGuestActions: (guest: Guest) => void;
  onPickSeat: (target: SeatTarget) => void;
  onSeat: (tableId: number, guestIds: number[]) => Promise<SeatResult>;
  onUnseat: (guestIds: number[]) => Promise<void>;
  /** Saves a new table order: every table id, top to bottom. */
  onReorderTables: (ids: number[]) => void;
  groupName: (guest: Guest) => string | undefined;
  onCreateTable: () => void;
}

/**
 * The seating plan for one event. Seats belong to guests, not groups: any
 * guest can sit at any table, and a group is only a shortcut for seating its
 * unseated members together.
 *
 * Guests and groups can be dragged onto a table, between tables, or back onto
 * the unseated list. Tables themselves can be reordered by their grip. Mouse drags start after a few pixels of movement; touch
 * drags after a short hold, so scrolling a phone is never hijacked.
 *
 * Phones: summary, the unseated list folded, then the tables.
 * Wide screens: the unseated list is a sticky sidebar beside a grid of tables.
 */
/** Drag data is either a guest/group being seated, or a table being reordered. */
const isTableDrag = (data: unknown): data is Extract<SeatDropData, { kind: 'table' }> =>
  (data as SeatDropData | undefined)?.kind === 'table';

/**
 * A dragged table only competes with other tables, by nearest centre, which
 * suits reordering a grid. A dragged guest lands on whatever is under the
 * pointer — a table or the unseated list.
 */
const collisionDetection: CollisionDetection = args => {
  if (isTableDrag(args.active.data.current)) {
    return closestCenter({
      ...args,
      droppableContainers: args.droppableContainers.filter(c => isTableDrag(c.data.current)),
    });
  }
  const hits = pointerWithin(args);
  return hits.length > 0 ? hits : rectIntersection(args);
};

export function TablesView(props: TablesViewProps) {
  const { tables, onSeat, onUnseat, onReorderTables } = props;
  const [dragging, setDragging] = useState<SeatTarget | null>(null);
  const [draggingTable, setDraggingTable] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } })
  );

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const onDragStart = (event: DragStartEvent) => {
    setNotice('');
    const data = event.active.data.current;
    if (isTableDrag(data)) {
      setDraggingTable(data.name);
      return;
    }
    setDragging((data as SeatTarget | undefined) ?? null);
  };

  const onDragEnd = async (event: DragEndEvent) => {
    setDragging(null);
    setDraggingTable(null);

    if (isTableDrag(event.active.data.current)) {
      if (!event.over || event.over.id === event.active.id) return;
      const ids = tables.map(t => `table-${t.id}`);
      const from = ids.indexOf(String(event.active.id));
      const to = ids.indexOf(String(event.over.id));
      if (from < 0 || to < 0) return;
      onReorderTables(arrayMove(tables, from, to).map(t => t.id));
      return;
    }

    const target = event.active.data.current as SeatTarget | undefined;
    const drop = event.over?.data.current as SeatDropData | undefined;
    if (!target || !drop) return;

    if (drop.kind === 'unseated') {
      if (target.tableId !== null) await onUnseat(target.guestIds);
      return;
    }
    if (drop.tableId === target.tableId) return;

    const result = await onSeat(drop.tableId, target.guestIds);
    if (!result.ok) {
      setNotice(
        `${drop.name} tidak cukup kursi: terisi ${result.occupied}/${result.capacity}, perlu ${result.incoming}.`
      );
    }
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={() => {
        setDragging(null);
        setDraggingTable(null);
      }}
    >
      <SeatingBoard {...props} dragging={dragging} />

      <DragOverlay dropAnimation={null}>
        {draggingTable && (
          <div className="inline-flex items-center rounded-xl bg-gray-700 px-4 py-3 text-sm font-semibold text-white shadow-2xl shadow-black/50 ring-2 ring-emerald-500">
            {draggingTable}
          </div>
        )}
        {dragging && (
          <div className="inline-flex max-w-xs items-center gap-2 rounded-xl bg-emerald-600 px-3 py-2 text-sm font-semibold text-white shadow-2xl shadow-black/50">
            <span className="truncate">{dragging.label}</span>
            <span className="flex-shrink-0 tabular-nums text-emerald-100">{dragging.pax} pax</span>
          </div>
        )}
      </DragOverlay>

      {notice && (
        <div
          role="alert"
          className="fixed inset-x-3 bottom-24 z-50 mx-auto max-w-md rounded-xl bg-red-950/95 px-4 py-3 text-sm text-red-200 shadow-xl md:bottom-6"
        >
          {notice}
        </div>
      )}
    </DndContext>
  );
}

/** The board's contents; split out so its drop zones sit inside the DndContext. */
function SeatingBoard({
  tables,
  capacity,
  progress,
  unseated,
  maxFree,
  searchQuery,
  isCollapsed,
  onToggle,
  onOpenTableActions,
  onOpenTable,
  onOpenGuestActions,
  onPickSeat,
  groupName,
  onCreateTable,
  dragging,
}: TablesViewProps & { dragging: SeatTarget | null }) {
  const [unseatedOpen, setUnseatedOpen] = useState(false);
  const isSearching = searchQuery.trim().length > 0;
  const showUnseated = unseatedOpen || isSearching;
  const shortfall = progress.totalPax - capacity;

  const unseatedDrop: SeatDropData = { kind: 'unseated' };
  const { setNodeRef: unseatedRef, isOver: overUnseated } = useDroppable({
    id: 'unseated',
    data: unseatedDrop,
  });
  // Only a seated guest can be dropped back onto the unseated list.
  const unseatedHighlight =
    dragging?.tableId != null ? (overUnseated ? 'ring-2 ring-amber-400' : 'ring-1 ring-gray-600') : '';

  if (tables.length === 0 && !isSearching) {
    return (
      <div className="rounded-2xl bg-gray-800 px-6 py-14 text-center">
        <p className="text-gray-400">Belum ada meja.</p>
        <p className="mt-1 text-sm text-gray-500">Satu meja menampung 10 pax.</p>
        <button
          type="button"
          onClick={onCreateTable}
          className="mt-4 min-h-11 rounded-xl bg-emerald-600 px-5 font-medium text-white transition-colors hover:bg-emerald-500 active:bg-emerald-700"
        >
          Buat meja pertama
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="mb-3 flex flex-wrap items-baseline gap-x-4 gap-y-1 rounded-2xl bg-gray-800 px-4 py-3 text-sm text-gray-400">
        <span>
          <span className="text-lg font-bold tabular-nums text-emerald-400">{progress.seatedPax}</span>/
          {capacity} kursi terisi
        </span>
        <span>
          <span className="font-semibold tabular-nums text-white">{progress.unseatedPax}</span> pax belum
          dapat meja
        </span>
        {shortfall > 0 && (
          <span className="text-amber-400">
            Tamu {progress.totalPax} pax, kursi {capacity}: kurang {shortfall} kursi
          </span>
        )}
        <span className="hidden text-gray-500 md:inline">
          Seret tamu ke meja untuk mendudukkan atau memindahkan; seret ⠿ untuk mengurutkan meja.
        </span>
      </div>

      <div className="md:flex md:items-start md:gap-4">
        <aside
          ref={unseatedRef}
          className={`mb-3 overflow-hidden rounded-2xl bg-gray-800 transition md:sticky md:top-[5.5rem] md:mb-0 md:max-h-[calc(100vh-6.5rem)] md:w-80 md:flex-shrink-0 md:overflow-y-auto lg:w-96 ${unseatedHighlight}`}
        >
          <button
            type="button"
            onClick={() => setUnseatedOpen(open => !open)}
            aria-expanded={showUnseated}
            className="flex min-h-[52px] w-full items-center gap-2.5 px-3 text-left transition-colors hover:bg-gray-750 active:bg-gray-750 md:pointer-events-none"
          >
            <ChevronIcon
              className={`h-4 w-4 flex-shrink-0 text-gray-400 transition-transform md:hidden ${
                showUnseated ? 'rotate-90' : ''
              }`}
            />
            <span className="min-w-0 flex-1 truncate font-semibold text-white">Belum punya meja</span>
            <span className="flex-shrink-0 rounded-full bg-amber-900/40 px-2.5 py-1 text-sm font-medium tabular-nums text-amber-300">
              {progress.unseatedPax} pax
            </span>
          </button>
          <div className={`border-t border-gray-700/60 ${showUnseated ? '' : 'hidden md:block'}`}>
            <UnseatedList
              sections={unseated}
              onPick={onPickSeat}
              maxPax={maxFree}
              forceExpanded={isSearching}
              draggable
            />
          </div>
        </aside>

        <div className="min-w-0 md:flex-1">
          <SortableContext items={tables.map(t => `table-${t.id}`)} strategy={rectSortingStrategy}>
            <div className="md:grid md:grid-cols-[repeat(auto-fill,minmax(260px,1fr))] md:items-start md:gap-3">
              {tables.map(table => (
                <TableSection
                  key={table.id}
                  table={table}
                  collapsed={isCollapsed(table.id)}
                  onToggle={onToggle}
                  onOpenActions={onOpenTableActions}
                  onOpenTable={onOpenTable}
                  onOpenGuestActions={onOpenGuestActions}
                  groupName={groupName}
                  dragging={dragging}
                  sortable={!isSearching}
                />
              ))}
            </div>
          </SortableContext>

          {tables.length === 0 && isSearching && (
            <p className="py-8 text-center text-gray-500">
              Tidak ada meja atau tamu duduk bernama “{searchQuery}”.
            </p>
          )}
        </div>
      </div>
    </>
  );
}

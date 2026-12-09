'use client';

import type { Guest } from '@/lib/types';
import type { InviterSectionModel } from '@/lib/guestTree';
import { groupTarget, guestTarget, type SeatTarget } from '@/lib/seating';
import { useCollapse } from '@/hooks/useCollapse';
import { DraggableSeat, StaticSeat } from './DraggableSeat';
import { ChevronIcon, PlusIcon } from './icons';
import { PaxMeta } from './ui';

interface UnseatedListProps {
  sections: InviterSectionModel[];
  onPick: (target: SeatTarget) => void;
  /** Most free seats at any one table; entries needing more cannot be seated anywhere. */
  maxPax?: number;
  /** Expand every group, e.g. while a search is active. */
  forceExpanded?: boolean;
  /** Rows can be dragged onto tables; needs an enclosing drag board. */
  draggable?: boolean;
}

/**
 * Guests still without a table, by inviter then group. A group row seats the
 * whole group in one tap; expanding it lets members be seated one by one,
 * which is the only way to place a group larger than a table.
 */
export function UnseatedList({
  sections,
  onPick,
  maxPax,
  forceExpanded = false,
  draggable = false,
}: UnseatedListProps) {
  const collapse = useCollapse<number>(true);
  const Seat = draggable ? DraggableSeat : StaticSeat;
  const fits = (pax: number) => maxPax === undefined || pax <= maxPax;

  if (sections.length === 0) {
    return <p className="px-4 py-6 text-center text-sm text-gray-500">Semua tamu sudah dapat meja.</p>;
  }

  return (
    <div>
      {sections.map(section => (
        <div key={section.inviter}>
          <div className="flex items-center justify-between border-t border-gray-700/60 bg-gray-850 px-4 py-1.5 first:border-t-0">
            <span className="text-xs font-medium uppercase tracking-wide text-gray-500">
              {section.inviter}
            </span>
            <span className="text-xs tabular-nums text-gray-500">{section.totalPax} pax</span>
          </div>

          {section.groups.map(group => {
            const collapsed = collapse.isCollapsed(group.id, forceExpanded);
            const target = groupTarget(group);
            return (
              <div key={group.id}>
                <Seat
                  id={`group-${group.id}`}
                  target={target}
                  disabled={!fits(target.pax)}
                  className="flex min-h-[48px] items-center border-t border-gray-700/60"
                >
                  <button
                    type="button"
                    onClick={() => collapse.toggle(group.id)}
                    aria-expanded={!collapsed}
                    className="flex min-h-[48px] min-w-0 flex-1 items-center gap-2 pl-4 pr-2 text-left transition-colors hover:bg-gray-700/40 active:bg-gray-700/60"
                  >
                    <ChevronIcon
                      className={`h-4 w-4 flex-shrink-0 text-gray-500 transition-transform ${
                        collapsed ? '' : 'rotate-90'
                      }`}
                    />
                    <span className="min-w-0 flex-1 truncate font-medium text-white">{group.name}</span>
                    <PaxMeta count={group.members.length} pax={target.pax} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onPick(target)}
                    disabled={!fits(target.pax)}
                    aria-label={`Dudukkan seluruh grup ${group.name}`}
                    title={fits(target.pax) ? 'Dudukkan seluruh grup' : 'Tidak ada meja yang muat — buka grup dan dudukkan per orang'}
                    className="mr-2 flex h-9 flex-shrink-0 items-center gap-1 rounded-lg bg-emerald-700/40 px-2.5 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-700/60 active:bg-emerald-700/70 disabled:bg-gray-700/40 disabled:text-gray-600"
                  >
                    <PlusIcon className="h-3.5 w-3.5" />
                    Semua
                  </button>
                </Seat>
                {!collapsed &&
                  group.members.map(member => (
                    <Seat key={member.id} id={`guest-${member.id}`} target={guestTarget(member)} disabled={!fits(member.pax)}>
                      <PickRow guest={member} nested fits={fits(member.pax)} onPick={onPick} />
                    </Seat>
                  ))}
              </div>
            );
          })}

          {section.ungrouped.map(guest => (
            <Seat key={guest.id} id={`guest-${guest.id}`} target={guestTarget(guest)} disabled={!fits(guest.pax)}>
              <PickRow guest={guest} fits={fits(guest.pax)} onPick={onPick} />
            </Seat>
          ))}
        </div>
      ))}
    </div>
  );
}

function PickRow({
  guest,
  nested = false,
  fits,
  onPick,
}: {
  guest: Guest;
  nested?: boolean;
  fits: boolean;
  onPick: (target: SeatTarget) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onPick(guestTarget(guest))}
      disabled={!fits}
      className={`flex min-h-[48px] w-full items-center gap-3 border-t border-gray-700/60 pr-3 text-left transition-colors hover:bg-gray-700/40 active:bg-gray-700/60 disabled:opacity-40 disabled:hover:bg-transparent ${
        nested ? 'pl-11' : 'pl-4'
      }`}
    >
      <span className="min-w-0 flex-1 truncate text-white">{guest.name}</span>
      <PaxMeta pax={guest.pax} />
    </button>
  );
}

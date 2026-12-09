import type { EventId } from './events';

export interface Guest {
  id: number;
  event: EventId;
  name: string;
  pax: number;
  invited_by: string;
  group_id: number | null;
  table_id: number | null;
}

export interface Group {
  id: number;
  event: EventId;
  name: string;
  invited_by: string | null;
  created_at?: string;
}

export interface GroupWithMembers extends Group {
  members: Guest[];
  total_pax: number;
}

export interface TableRow {
  id: number;
  event: EventId;
  name: string;
  /** Seats are counted in pax, not in invitations. */
  capacity: number;
  /** Display order chosen by dragging; ties fall back to id. */
  sort_order: number;
  created_at?: string;
}

export interface TableWithMembers extends TableRow {
  members: Guest[];
  occupied: number;
  remaining: number;
}

/** Outcome of a seating attempt, carrying the numbers needed to explain a refusal. */
export interface SeatResult {
  ok: boolean;
  capacity: number;
  occupied: number;
  incoming: number;
}

/** An inviter's pax cap for one event; 0 means no cap. */
export interface InviterLimit {
  name: string;
  max_pax: number;
}

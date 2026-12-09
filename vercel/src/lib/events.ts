/**
 * The occasions that each keep their own, fully separate guest list, with the
 * number of ten-seat tables booked for each.
 */
export const EVENTS = [
  { id: 'sangjit', label: 'Sangjit', tables: 5 },
  { id: 'wedding', label: 'Wedding', tables: 30 },
] as const;

export type EventId = (typeof EVENTS)[number]['id'];

/** Rows created before events existed belong to the wedding list. */
export const DEFAULT_EVENT: EventId = 'wedding';

export const isEventId = (value: unknown): value is EventId =>
  EVENTS.some(e => e.id === value);

export const tableCountFor = (event: EventId): number =>
  EVENTS.find(e => e.id === event)!.tables;

/** The occasions that each keep their own, fully separate guest list. */
export const EVENTS = [
  { id: 'sangjit', label: 'Sangjit' },
  { id: 'wedding', label: 'Wedding' },
] as const;

export type EventId = (typeof EVENTS)[number]['id'];

/** Rows created before events existed belong to the wedding list. */
export const DEFAULT_EVENT: EventId = 'wedding';

export const isEventId = (value: unknown): value is EventId =>
  EVENTS.some(e => e.id === value);

/** The refusal shown when a guest would take their inviter past the pax limit. */
export function limitError(inviter: string, remaining: number | null, requested: number): string {
  return `Melebihi batas pax untuk ${inviter}. Sisa: ${remaining ?? 0}, diminta: ${requested}`;
}

/**
 * How many more pax `inviter` may bring, or null when they have no cap.
 * `except` is the guest being edited: their current pax is not counted, as
 * the edit replaces it.
 */
export function remainingFor(
  limits: Record<string, number>,
  paxByInviter: Record<string, number>,
  inviter: string,
  except?: { invited_by: string; pax: number } | null
): number | null {
  const max = limits[inviter] ?? 0;
  if (max <= 0) return null;
  const used = (paxByInviter[inviter] ?? 0) - (except?.invited_by === inviter ? except.pax : 0);
  return Math.max(0, max - used);
}

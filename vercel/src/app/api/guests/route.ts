import { NextResponse } from 'next/server';
import { getGuests, addGuest, initDb, remainingPax } from '@/lib/db';
import { isEventId } from '@/lib/events';
import { limitError } from '@/lib/limits';

const badEvent = () => NextResponse.json({ error: 'Unknown event' }, { status: 400 });

export async function GET(request: Request) {
  const event = new URL(request.url).searchParams.get('event');
  if (!isEventId(event)) return badEvent();
  await initDb();
  const guests = await getGuests(event);
  return NextResponse.json(guests);
}

export async function POST(request: Request) {
  const { event, name, pax, invitedBy, groupId } = await request.json();
  if (!isEventId(event)) return badEvent();

  const guest = await addGuest(event, name, pax, invitedBy, groupId ?? null);
  if (!guest) {
    const remaining = await remainingPax(event, invitedBy);
    return NextResponse.json({ error: limitError(invitedBy, remaining, pax) }, { status: 409 });
  }
  return NextResponse.json(guest);
}

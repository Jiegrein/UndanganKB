import { NextResponse } from 'next/server';
import { getGuests, addGuest, initDb } from '@/lib/db';
import { isEventId } from '@/lib/events';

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
  return NextResponse.json(guest);
}

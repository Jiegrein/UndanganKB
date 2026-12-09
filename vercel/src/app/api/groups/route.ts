import { NextResponse } from 'next/server';
import { getGroups, createGroup, initDb } from '@/lib/db';
import { isEventId } from '@/lib/events';

const badEvent = () => NextResponse.json({ error: 'Unknown event' }, { status: 400 });

export async function GET(request: Request) {
  const event = new URL(request.url).searchParams.get('event');
  if (!isEventId(event)) return badEvent();
  await initDb();
  const groups = await getGroups(event);
  return NextResponse.json(groups);
}

export async function POST(request: Request) {
  const { event, name, invitedBy, guestIds } = await request.json();
  if (!isEventId(event)) return badEvent();
  const group = await createGroup(event, name, invitedBy ?? null, guestIds);
  return NextResponse.json(group);
}

import { NextResponse } from 'next/server';
import { getInviterLimits, setInviterLimit } from '@/lib/db';
import { isEventId } from '@/lib/events';

const badEvent = () => NextResponse.json({ error: 'Unknown event' }, { status: 400 });

// No initDb here: the client loads guests first, and that GET runs the migration.
export async function GET(request: Request) {
  const event = new URL(request.url).searchParams.get('event');
  if (!isEventId(event)) return badEvent();
  return NextResponse.json(await getInviterLimits(event));
}

export async function PUT(request: Request) {
  const { event, name, maxPax } = await request.json();
  if (!isEventId(event)) return badEvent();

  if (typeof name !== 'string' || !name.trim()) {
    return NextResponse.json({ error: 'Nama pengundang kosong' }, { status: 400 });
  }
  if (!Number.isInteger(maxPax) || maxPax < 0) {
    return NextResponse.json({ error: 'maxPax harus angka >= 0' }, { status: 400 });
  }

  return NextResponse.json(await setInviterLimit(event, name, maxPax));
}

import { NextResponse } from 'next/server';
import { createTable, ensureTables, getTables, initDb } from '@/lib/db';
import { isEventId, tableCountFor } from '@/lib/events';

const badEvent = () => NextResponse.json({ error: 'Unknown event' }, { status: 400 });

export async function GET(request: Request) {
  const event = new URL(request.url).searchParams.get('event');
  if (!isEventId(event)) return badEvent();
  await initDb();
  await ensureTables(event, tableCountFor(event));
  const tables = await getTables(event);
  return NextResponse.json(tables);
}

export async function POST(request: Request) {
  const { event, name } = await request.json();
  if (!isEventId(event)) return badEvent();
  const table = await createTable(event, name);
  return NextResponse.json(table);
}

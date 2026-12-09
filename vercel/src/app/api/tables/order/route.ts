import { NextResponse } from 'next/server';
import { reorderTables } from '@/lib/db';
import { isEventId } from '@/lib/events';

/** Saves the table order chosen by dragging: `ids` lists every table, top to bottom. */
export async function PUT(request: Request) {
  const { event, ids } = await request.json();
  const validIds = Array.isArray(ids) && ids.length > 0 && ids.every(Number.isInteger);
  if (!isEventId(event) || !validIds) {
    return NextResponse.json({ error: 'Invalid order' }, { status: 400 });
  }
  await reorderTables(event, ids);
  return NextResponse.json({ success: true });
}

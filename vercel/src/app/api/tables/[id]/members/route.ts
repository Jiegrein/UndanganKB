import { NextResponse } from 'next/server';
import { assignGuestsToTable, clearTable, removeGuestsFromTable } from '@/lib/db';

export async function POST(request: Request, { params }: { params: { id: string } }) {
  const { guestIds } = await request.json();
  const result = await assignGuestsToTable(Number(params.id), guestIds);

  // 409: the batch would have pushed the table past its pax capacity.
  return NextResponse.json(result, { status: result.ok ? 200 : 409 });
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  const { guestIds } = await request.json().catch(() => ({ guestIds: undefined }));

  if (Array.isArray(guestIds)) {
    await removeGuestsFromTable(guestIds);
  } else {
    await clearTable(Number(params.id));
  }

  return NextResponse.json({ success: true });
}

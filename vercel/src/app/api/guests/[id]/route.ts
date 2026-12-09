import { NextResponse } from 'next/server';
import { updateGuest, deleteGuest, getGuest, remainingPax } from '@/lib/db';
import { limitError } from '@/lib/limits';

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  const id = Number(params.id);
  const { name, pax, invitedBy } = await request.json();

  const guest = await updateGuest(id, name, pax, invitedBy);
  if (guest) return NextResponse.json(guest);

  const existing = await getGuest(id);
  if (!existing) {
    return NextResponse.json({ error: 'Tamu tidak ditemukan' }, { status: 404 });
  }
  const remaining = await remainingPax(existing.event, invitedBy, id);
  return NextResponse.json({ error: limitError(invitedBy, remaining, pax) }, { status: 409 });
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  await deleteGuest(Number(params.id));
  return NextResponse.json({ success: true });
}

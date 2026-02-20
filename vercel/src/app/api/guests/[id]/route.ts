import { NextResponse } from 'next/server';
import { updateGuest, deleteGuest, getGuestById, getInviterLimit, getTotalPaxByInviter } from '@/lib/db';

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  const { name, pax, invitedBy } = await request.json();
  const id = Number(params.id);

  const currentGuest = await getGuestById(id);
  if (!currentGuest) {
    return NextResponse.json({ error: 'Tamu tidak ditemukan' }, { status: 404 });
  }

  const limit = await getInviterLimit(invitedBy);
  if (limit && limit.max_pax > 0) {
    const currentTotal = await getTotalPaxByInviter(invitedBy);
    const existingPaxToSubtract = currentGuest.invited_by === invitedBy ? currentGuest.pax : 0;
    const projectedTotal = currentTotal - existingPaxToSubtract + pax;
    if (projectedTotal > limit.max_pax) {
      const remaining = limit.max_pax - currentTotal + existingPaxToSubtract;
      return NextResponse.json(
        { error: `Melebihi batas pax untuk ${invitedBy}. Sisa: ${remaining}, diminta: ${pax}` },
        { status: 400 }
      );
    }
  }

  const guest = await updateGuest(id, name, pax, invitedBy);
  return NextResponse.json(guest);
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  await deleteGuest(Number(params.id));
  return NextResponse.json({ success: true });
}

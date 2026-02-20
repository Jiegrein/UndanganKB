import { NextResponse } from 'next/server';
import { getGuests, addGuest, initDb, getInviterLimit, getTotalPaxByInviter } from '@/lib/db';

export async function GET() {
  await initDb();
  const guests = await getGuests();
  return NextResponse.json(guests);
}

export async function POST(request: Request) {
  const { name, pax, invitedBy } = await request.json();

  const limit = await getInviterLimit(invitedBy);
  if (limit && limit.max_pax > 0) {
    const currentTotal = await getTotalPaxByInviter(invitedBy);
    if (currentTotal + pax > limit.max_pax) {
      return NextResponse.json(
        { error: `Melebihi batas pax untuk ${invitedBy}. Sisa: ${limit.max_pax - currentTotal}, diminta: ${pax}` },
        { status: 400 }
      );
    }
  }

  const guest = await addGuest(name, pax, invitedBy);
  return NextResponse.json(guest);
}

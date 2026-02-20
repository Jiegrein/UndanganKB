import { NextResponse } from 'next/server';
import { getInviterLimits, updateInviterLimit, initDb } from '@/lib/db';

export async function GET() {
  await initDb();
  const limits = await getInviterLimits();
  return NextResponse.json(limits);
}

export async function PUT(request: Request) {
  const { name, maxPax } = await request.json();

  if (typeof maxPax !== 'number' || maxPax < 0) {
    return NextResponse.json(
      { error: 'maxPax harus angka >= 0' },
      { status: 400 }
    );
  }

  const limit = await updateInviterLimit(name, maxPax);
  return NextResponse.json(limit);
}

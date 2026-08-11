import { NextResponse } from 'next/server';
import { deleteTable, updateTable } from '@/lib/db';

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  const { name } = await request.json();
  const table = await updateTable(Number(params.id), name);
  return NextResponse.json(table);
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  await deleteTable(Number(params.id));
  return NextResponse.json({ success: true });
}

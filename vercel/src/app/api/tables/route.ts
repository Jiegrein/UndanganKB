import { NextResponse } from 'next/server';
import { createTable, getTables, initDb } from '@/lib/db';

export async function GET() {
  await initDb();
  const tables = await getTables();
  return NextResponse.json(tables);
}

export async function POST(request: Request) {
  const { name } = await request.json();
  const table = await createTable(name);
  return NextResponse.json(table);
}

import { neon, type NeonQueryFunction } from '@neondatabase/serverless';
import type { Group, GroupWithMembers, Guest, SeatResult, TableRow } from './types';

export type {
  Group,
  GroupWithMembers,
  Guest,
  SeatResult,
  TableRow,
  TableWithMembers,
} from './types';
import type { EventId } from './events';

let connection: NeonQueryFunction<false, false> | null = null;

/**
 * Connects on first query instead of at import time, so `next build` does not
 * need the database secret — only serving a request does.
 */
function db(): NeonQueryFunction<false, false> {
  if (!connection) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL is not set');
    connection = neon(url);
  }
  return connection;
}

const sql = ((strings: TemplateStringsArray, ...values: unknown[]) =>
  db()(strings, ...values)) as NeonQueryFunction<false, false>;

export async function initDb() {
  await sql`
    CREATE TABLE IF NOT EXISTS guest_groups (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      invited_by VARCHAR(100),
      created_at TIMESTAMP DEFAULT NOW()
    )
  `;

  await sql`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'guest_groups' AND column_name = 'invited_by'
      ) THEN
        ALTER TABLE guest_groups ADD COLUMN invited_by VARCHAR(100);
      END IF;
    END $$;
  `;

  await sql`
    UPDATE guest_groups SET invited_by = 'Abed' WHERE invited_by IS NULL
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS guests (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      pax INTEGER NOT NULL DEFAULT 1,
      invited_by VARCHAR(100) NOT NULL,
      group_id INTEGER REFERENCES guest_groups(id) ON DELETE SET NULL,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `;

  await sql`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'guests' AND column_name = 'group_id'
      ) THEN
        ALTER TABLE guests ADD COLUMN group_id INTEGER REFERENCES guest_groups(id) ON DELETE SET NULL;
      END IF;
    END $$;
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS guest_tables (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      capacity INTEGER NOT NULL DEFAULT 10,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `;

  await sql`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'guests' AND column_name = 'table_id'
      ) THEN
        ALTER TABLE guests ADD COLUMN table_id INTEGER REFERENCES guest_tables(id) ON DELETE SET NULL;
      END IF;
    END $$;
  `;
  // Sangjit and wedding keep separate lists. The default backfills every
  // existing row as 'wedding', which is the list that predates this column.
  await sql`ALTER TABLE guest_groups ADD COLUMN IF NOT EXISTS event VARCHAR(20) NOT NULL DEFAULT 'wedding'`;
  await sql`ALTER TABLE guests ADD COLUMN IF NOT EXISTS event VARCHAR(20) NOT NULL DEFAULT 'wedding'`;
  await sql`ALTER TABLE guest_tables ADD COLUMN IF NOT EXISTS event VARCHAR(20) NOT NULL DEFAULT 'wedding'`;

  // User-chosen display order of tables; ties (e.g. rows from before this
  // column) fall back to id, so the existing order is kept until rearranged.
  await sql`ALTER TABLE guest_tables ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0`;
}

export async function getGuests(event: EventId) {
  // Newest first, so a guest just added is at the top of their section.
  const rows = await sql`SELECT * FROM guests WHERE event = ${event} ORDER BY id DESC`;
  return rows;
}

export async function addGuest(
  event: EventId,
  name: string,
  pax: number,
  invitedBy: string,
  groupId?: number | null
) {
  const rows = await sql`
    INSERT INTO guests (event, name, pax, invited_by, group_id)
    VALUES (${event}, ${name}, ${pax}, ${invitedBy}, ${groupId ?? null})
    RETURNING *
  `;
  return rows[0];
}

export async function updateGuest(id: number, name: string, pax: number, invitedBy: string) {
  const rows = await sql`
    UPDATE guests
    SET name = ${name}, pax = ${pax}, invited_by = ${invitedBy}
    WHERE id = ${id}
    RETURNING *
  `;
  return rows[0];
}

export async function deleteGuest(id: number) {
  await sql`DELETE FROM guests WHERE id = ${id}`;
}

export async function getGroups(event: EventId): Promise<GroupWithMembers[]> {
  const groups = await sql`SELECT * FROM guest_groups WHERE event = ${event} ORDER BY id`;
  const guests = await sql`
    SELECT * FROM guests WHERE event = ${event} AND group_id IS NOT NULL ORDER BY id DESC
  `;

  return groups.map(group => {
    const members = guests.filter(g => g.group_id === group.id);
    return {
      ...group,
      members,
      total_pax: members.reduce((sum, m) => sum + m.pax, 0)
    } as GroupWithMembers;
  });
}

export async function createGroup(
  event: EventId,
  name: string,
  invitedBy: string | null,
  guestIds?: number[]
): Promise<GroupWithMembers> {
  const rows = await sql`
    INSERT INTO guest_groups (event, name, invited_by)
    VALUES (${event}, ${name}, ${invitedBy})
    RETURNING *
  `;
  const group = rows[0] as Group;

  if (guestIds && guestIds.length > 0) {
    await sql`UPDATE guests SET group_id = ${group.id} WHERE id = ANY(${guestIds})`;
  }

  const members = guestIds && guestIds.length > 0
    ? await sql`SELECT * FROM guests WHERE group_id = ${group.id} ORDER BY id DESC`
    : [];

  return {
    ...group,
    members: members as Guest[],
    total_pax: members.reduce((sum, m) => sum + (m as Guest).pax, 0)
  };
}

export async function updateGroup(id: number, name: string): Promise<Group> {
  const rows = await sql`
    UPDATE guest_groups
    SET name = ${name}
    WHERE id = ${id}
    RETURNING *
  `;
  return rows[0] as Group;
}

export async function deleteGroup(id: number): Promise<void> {
  await sql`DELETE FROM guest_groups WHERE id = ${id}`;
}

export async function addGuestsToGroup(groupId: number, guestIds: number[]): Promise<Guest[]> {
  await sql`UPDATE guests SET group_id = ${groupId} WHERE id = ANY(${guestIds})`;
  const rows = await sql`SELECT * FROM guests WHERE group_id = ${groupId} ORDER BY id DESC`;
  return rows as Guest[];
}

export async function removeGuestsFromGroup(guestIds: number[]): Promise<void> {
  await sql`UPDATE guests SET group_id = NULL WHERE id = ANY(${guestIds})`;
}

export async function getTables(event: EventId): Promise<TableRow[]> {
  const rows = await sql`SELECT * FROM guest_tables WHERE event = ${event} ORDER BY sort_order, id`;
  return rows as TableRow[];
}

/**
 * Creates an event's booked tables (Meja 1..count) the first time the event is
 * opened with none. The advisory lock serialises concurrent first loads, so
 * two devices opening the app together cannot seed the tables twice.
 */
export async function ensureTables(event: EventId, count: number): Promise<void> {
  const client = db();
  await client.transaction([
    client`SELECT pg_advisory_xact_lock(hashtext(${`guest_tables:${event}`}))`,
    client`
      INSERT INTO guest_tables (event, name, sort_order)
      SELECT ${event}, 'Meja ' || n, n FROM generate_series(1, ${count}::int) AS n
      WHERE NOT EXISTS (SELECT 1 FROM guest_tables WHERE event = ${event})
    `,
  ]);
}

export async function createTable(event: EventId, name: string): Promise<TableRow> {
  const rows = await sql`
    INSERT INTO guest_tables (event, name, sort_order)
    VALUES (
      ${event},
      ${name},
      (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM guest_tables WHERE event = ${event})
    )
    RETURNING *
  `;
  return rows[0] as TableRow;
}

/**
 * Saves a new display order: each id's position in `ids` becomes its
 * sort_order. Scoped to the event so ids from another event are ignored.
 */
export async function reorderTables(event: EventId, ids: number[]): Promise<void> {
  await sql`
    UPDATE guest_tables AS t
    SET sort_order = v.position
    FROM unnest(${ids}::int[]) WITH ORDINALITY AS v(id, position)
    WHERE t.id = v.id AND t.event = ${event}
  `;
}

export async function updateTable(id: number, name: string): Promise<TableRow> {
  const rows = await sql`
    UPDATE guest_tables
    SET name = ${name}
    WHERE id = ${id}
    RETURNING *
  `;
  return rows[0] as TableRow;
}

export async function deleteTable(id: number): Promise<void> {
  await sql`DELETE FROM guest_tables WHERE id = ${id}`;
}

const MAX_SEAT_ATTEMPTS = 3;

/** Postgres serialization failure: the transaction lost a read/write race. */
function isSerializationFailure(error: unknown): boolean {
  if ((error as { code?: string } | null)?.code === '40001') return true;
  const message = error instanceof Error ? error.message : String(error);
  return message.includes('could not serialize access');
}

/**
 * Seats guests, refusing the whole batch if it would exceed the table's pax
 * capacity. Capacity is summed in pax, so a 2-pax invitation takes two seats.
 *
 * The check lives inside the UPDATE, which stops a client with stale data from
 * overfilling a table. That alone is not enough: under the default READ
 * COMMITTED, two overlapping statements each see the pre-write occupancy and
 * both pass, so 6 + 6 lands in a 10-seat table. Running it SERIALIZABLE makes
 * Postgres detect that read/write dependency and abort one side, and the retry
 * then re-checks against the committed total.
 */
export async function assignGuestsToTable(
  tableId: number,
  guestIds: number[]
): Promise<SeatResult> {
  const client = db();

  const readState = async (): Promise<Omit<SeatResult, 'ok'>> => {
    const [state] = await client`
      SELECT
        (SELECT capacity FROM guest_tables WHERE id = ${tableId}) AS capacity,
        (SELECT COALESCE(SUM(pax), 0) FROM guests WHERE table_id = ${tableId}) AS occupied,
        (
          SELECT COALESCE(SUM(pax), 0) FROM guests
          WHERE id = ANY(${guestIds}) AND table_id IS DISTINCT FROM ${tableId}
        ) AS incoming
    `;
    return {
      capacity: Number(state?.capacity ?? 0),
      occupied: Number(state?.occupied ?? 0),
      incoming: Number(state?.incoming ?? 0),
    };
  };

  if (guestIds.length === 0) return { ok: true, ...(await readState()) };

  for (let attempt = 1; ; attempt++) {
    try {
      const [seated] = await client.transaction(
        [
          client`
            UPDATE guests
            SET table_id = ${tableId}
            WHERE id = ANY(${guestIds})
              AND event = (SELECT event FROM guest_tables WHERE id = ${tableId})
              AND (SELECT COALESCE(SUM(pax), 0) FROM guests WHERE table_id = ${tableId})
                + (
                  SELECT COALESCE(SUM(pax), 0) FROM guests
                  WHERE id = ANY(${guestIds}) AND table_id IS DISTINCT FROM ${tableId}
                )
                <= (SELECT capacity FROM guest_tables WHERE id = ${tableId})
            RETURNING id
          `,
        ],
        { isolationLevel: 'Serializable' }
      );

      // Read after the write, so a refusal reports the totals that caused it.
      return { ok: seated.length > 0, ...(await readState()) };
    } catch (error) {
      if (attempt >= MAX_SEAT_ATTEMPTS || !isSerializationFailure(error)) throw error;
    }
  }
}

export async function removeGuestsFromTable(guestIds: number[]): Promise<void> {
  await sql`UPDATE guests SET table_id = NULL WHERE id = ANY(${guestIds})`;
}

/** Clears a table without deleting it. */
export async function clearTable(tableId: number): Promise<void> {
  await sql`UPDATE guests SET table_id = NULL WHERE table_id = ${tableId}`;
}

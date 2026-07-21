import { NextRequest, NextResponse } from "next/server";
import { sql, ENTRY_TYPES } from "@/lib/db";

export const dynamic = "force-dynamic";

async function getCoachIdByUrlKey(urlKey: string): Promise<string | null> {
  const rows = await sql`select id from hockey_coaches where url_key = ${urlKey}`;
  return rows[0]?.id ?? null;
}

export async function GET(
  req: NextRequest,
  { params }: { params: { urlKey: string } }
) {
  try {
    const coachId = await getCoachIdByUrlKey(params.urlKey);
    if (!coachId) {
      return NextResponse.json({ error: "Ungültiger Link." }, { status: 404 });
    }

    const { searchParams } = new URL(req.url);
    const from = searchParams.get("from");
    const to = searchParams.get("to");

    const rows = await sql`
      select id, coach_id, entry_date, types, team, note, created_at
      from hockey_entries
      where coach_id = ${coachId}
        and (${from}::date is null or entry_date >= ${from}::date)
        and (${to}::date is null or entry_date <= ${to}::date)
      order by entry_date desc, created_at desc
    `;
    return NextResponse.json(rows);
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Datenbankfehler beim Laden der Einträge." },
      { status: 500 }
    );
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: { urlKey: string } }
) {
  try {
    const coachId = await getCoachIdByUrlKey(params.urlKey);
    if (!coachId) {
      return NextResponse.json({ error: "Ungültiger Link." }, { status: 404 });
    }

    const body = await req.json();
    const entryDate: string = body.entry_date ?? "";
    const types: string[] = Array.isArray(body.types) ? body.types : [];
    const team: string | null = body.team?.trim() || null;
    const note: string | null = body.note?.trim() || null;

    if (!entryDate) {
      return NextResponse.json({ error: "Datum fehlt." }, { status: 400 });
    }
    const validTypes = types.filter((t) => (ENTRY_TYPES as readonly string[]).includes(t));
    if (validTypes.length === 0) {
      return NextResponse.json(
        { error: "Mindestens eine Art muss ausgewählt sein." },
        { status: 400 }
      );
    }

    const rows = await sql`
      insert into hockey_entries (coach_id, entry_date, types, team, note)
      values (${coachId}, ${entryDate}::date, ${validTypes}, ${team}, ${note})
      returning id, coach_id, entry_date, types, team, note, created_at
    `;
    return NextResponse.json(rows[0], { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Datenbankfehler beim Anlegen des Eintrags." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { urlKey: string } }
) {
  try {
    const coachId = await getCoachIdByUrlKey(params.urlKey);
    if (!coachId) {
      return NextResponse.json({ error: "Ungültiger Link." }, { status: 404 });
    }

    const { searchParams } = new URL(req.url);
    const from = searchParams.get("from");
    const to = searchParams.get("to");

    const rows = await sql`
      delete from hockey_entries
      where coach_id = ${coachId}
        and (${from}::date is null or entry_date >= ${from}::date)
        and (${to}::date is null or entry_date <= ${to}::date)
      returning id
    `;
    return NextResponse.json({ ok: true, deleted: rows.length });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Datenbankfehler beim Löschen der Einträge." },
      { status: 500 }
    );
  }
}

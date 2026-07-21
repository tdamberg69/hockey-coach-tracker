import { NextRequest, NextResponse } from "next/server";
import { sql, ENTRY_TYPES } from "@/lib/db";

export const dynamic = "force-dynamic";

async function getCoachIdByUrlKey(urlKey: string): Promise<string | null> {
  const rows = await sql`select id from hockey_coaches where url_key = ${urlKey}`;
  return rows[0]?.id ?? null;
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { urlKey: string; id: string } }
) {
  try {
    const coachId = await getCoachIdByUrlKey(params.urlKey);
    if (!coachId) {
      return NextResponse.json({ error: "Ungültiger Link." }, { status: 404 });
    }

    const existingRows = await sql`
      select id, coach_id, entry_date, types, team, note, created_at
      from hockey_entries where id = ${params.id} and coach_id = ${coachId}
    `;
    const existing = existingRows[0];
    if (!existing) {
      return NextResponse.json({ error: "Eintrag nicht gefunden." }, { status: 404 });
    }

    const body = await req.json();
    const entryDate: string = body.entry_date || existing.entry_date;
    let types: string[] = existing.types;
    if (Array.isArray(body.types)) {
      const validTypes = body.types.filter((t: string) =>
        (ENTRY_TYPES as readonly string[]).includes(t)
      );
      if (validTypes.length === 0) {
        return NextResponse.json(
          { error: "Mindestens eine Art muss ausgewählt sein." },
          { status: 400 }
        );
      }
      types = validTypes;
    }
    const team: string | null =
      body.team === undefined ? existing.team : body.team?.trim() || null;
    const note: string | null =
      body.note === undefined ? existing.note : body.note?.trim() || null;

    const rows = await sql`
      update hockey_entries
      set entry_date = ${entryDate}::date, types = ${types}, team = ${team}, note = ${note}
      where id = ${params.id}
      returning id, coach_id, entry_date, types, team, note, created_at
    `;
    return NextResponse.json(rows[0]);
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Datenbankfehler beim Aktualisieren des Eintrags." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { urlKey: string; id: string } }
) {
  try {
    const coachId = await getCoachIdByUrlKey(params.urlKey);
    if (!coachId) {
      return NextResponse.json({ error: "Ungültiger Link." }, { status: 404 });
    }
    await sql`delete from hockey_entries where id = ${params.id} and coach_id = ${coachId}`;
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Datenbankfehler beim Löschen des Eintrags." },
      { status: 500 }
    );
  }
}

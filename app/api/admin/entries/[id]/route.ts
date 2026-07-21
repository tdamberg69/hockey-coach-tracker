import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { isAdminRequest } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "Nicht autorisiert." }, { status: 401 });
  }
  try {
    const body = await req.json();
    const existingRows = await sql`
      select id, coach_id, entry_date, types, team, note, created_at
      from hockey_entries where id = ${params.id}
    `;
    const existing = existingRows[0];
    if (!existing) {
      return NextResponse.json({ error: "Eintrag nicht gefunden." }, { status: 404 });
    }

    const entryDate: string =
      typeof body.entry_date === "string" && body.entry_date
        ? body.entry_date
        : existing.entry_date;
    const types: string[] =
      Array.isArray(body.types) && body.types.length > 0
        ? body.types
        : existing.types;
    const team: string | null =
      body.team === undefined ? existing.team : body.team || null;
    const note: string | null =
      body.note === undefined ? existing.note : body.note || null;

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
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "Nicht autorisiert." }, { status: 401 });
  }
  try {
    await sql`delete from hockey_entries where id = ${params.id}`;
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Datenbankfehler beim Löschen des Eintrags." },
      { status: 500 }
    );
  }
}

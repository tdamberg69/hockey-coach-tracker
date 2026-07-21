import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { isAdminRequest } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "Nicht autorisiert." }, { status: 401 });
  }
  try {
    const { searchParams } = new URL(req.url);
    const from = searchParams.get("from"); // YYYY-MM-DD oder null
    const to = searchParams.get("to");
    const coachId = searchParams.get("coach_id");

    const rows = await sql`
      select e.id, e.coach_id, e.entry_date, e.types, e.team, e.note, e.created_at,
             c.name as coach_name
      from hockey_entries e
      join hockey_coaches c on c.id = e.coach_id
      where (${from}::date is null or e.entry_date >= ${from}::date)
        and (${to}::date is null or e.entry_date <= ${to}::date)
        and (${coachId}::uuid is null or e.coach_id = ${coachId}::uuid)
      order by e.entry_date desc, c.name asc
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

export async function DELETE(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "Nicht autorisiert." }, { status: 401 });
  }
  try {
    const { searchParams } = new URL(req.url);
    const from = searchParams.get("from");
    const to = searchParams.get("to");
    const coachId = searchParams.get("coach_id");

    const rows = await sql`
      delete from hockey_entries e
      using hockey_coaches c
      where e.coach_id = c.id
        and (${from}::date is null or e.entry_date >= ${from}::date)
        and (${to}::date is null or e.entry_date <= ${to}::date)
        and (${coachId}::uuid is null or e.coach_id = ${coachId}::uuid)
      returning e.id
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

import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { isAdminRequest } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "Nicht autorisiert." }, { status: 401 });
  }
  try {
    const rows = await sql`
      select id, name, url_key, created_at
      from hockey_coaches
      order by name asc
    `;
    return NextResponse.json(rows);
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Datenbankfehler beim Laden der Coaches." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "Nicht autorisiert." }, { status: 401 });
  }
  try {
    const body = await req.json();
    const name: string = (body.name ?? "").trim();
    const urlKey: string = (body.url_key ?? "").trim();

    if (!name || !urlKey) {
      return NextResponse.json(
        { error: "Name und URL-Parameter sind Pflichtfelder." },
        { status: 400 }
      );
    }

    const rows = await sql`
      insert into hockey_coaches (name, url_key)
      values (${name}, ${urlKey})
      returning id, name, url_key, created_at
    `;
    return NextResponse.json(rows[0], { status: 201 });
  } catch (err: any) {
    console.error(err);
    if (err?.code === "23505") {
      return NextResponse.json(
        { error: "Dieser URL-Parameter wird bereits verwendet." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Datenbankfehler beim Anlegen des Coaches." },
      { status: 500 }
    );
  }
}

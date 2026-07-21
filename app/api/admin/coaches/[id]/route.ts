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
      select id, name, url_key, created_at from hockey_coaches where id = ${params.id}
    `;
    const existing = existingRows[0];
    if (!existing) {
      return NextResponse.json({ error: "Coach nicht gefunden." }, { status: 404 });
    }

    const name: string =
      typeof body.name === "string" && body.name.trim()
        ? body.name.trim()
        : existing.name;
    const urlKey: string =
      typeof body.url_key === "string" && body.url_key.trim()
        ? body.url_key.trim()
        : existing.url_key;

    const rows = await sql`
      update hockey_coaches
      set name = ${name}, url_key = ${urlKey}
      where id = ${params.id}
      returning id, name, url_key, created_at
    `;
    return NextResponse.json(rows[0]);
  } catch (err: any) {
    console.error(err);
    if (err?.code === "23505") {
      return NextResponse.json(
        { error: "Dieser URL-Parameter wird bereits verwendet." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Datenbankfehler beim Aktualisieren des Coaches." },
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
    // Einträge dieses Coaches werden per ON DELETE CASCADE mitgelöscht.
    await sql`delete from hockey_coaches where id = ${params.id}`;
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Datenbankfehler beim Löschen des Coaches." },
      { status: 500 }
    );
  }
}

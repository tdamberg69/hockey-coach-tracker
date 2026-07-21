import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: { urlKey: string } }
) {
  try {
    const rows = await sql`
      select id, name, url_key, created_at
      from hockey_coaches
      where url_key = ${params.urlKey}
    `;
    if (!rows[0]) {
      return NextResponse.json(
        { error: "Kein Coach mit diesem Link gefunden." },
        { status: 404 }
      );
    }
    return NextResponse.json(rows[0]);
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Datenbankfehler." },
      { status: 500 }
    );
  }
}

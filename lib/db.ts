import { neon } from "@neondatabase/serverless";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.warn(
    "DATABASE_URL fehlt. Bitte in Vercel unter Settings → Environment Variables setzen (siehe README)."
  );
}

export const sql = neon(
  databaseUrl || "postgresql://user:password@host.neon.tech/dbname?sslmode=require"
);

export type Coach = {
  id: string;
  name: string;
  url_key: string;
  created_at: string;
};

export const ENTRY_TYPES = [
  "Training",
  "Coaching",
  "Schiedsrichter",
  "Sonstiges",
] as const;
export type EntryType = (typeof ENTRY_TYPES)[number];

export type Entry = {
  id: string;
  coach_id: string;
  entry_date: string; // ISO date, z.B. "2026-05-12"
  types: string[];
  team: string | null;
  note: string | null;
  created_at: string;
};

export type EntryWithCoach = Entry & { coach_name: string };

import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export default function Home() {
  return (
    <main className="min-h-screen flex items-center justify-center px-5">
      <div className="max-w-md text-center animate-fade-in-up">
        <h1 className="font-display text-4xl font-semibold mb-3">
          Hockey Coach Tracker
        </h1>
        <p className="text-steel-700/80 mb-8">
          Diese App wird über deinen persönlichen Link genutzt, den du vom
          Admin erhalten hast (z.B. <span className="font-mono">/c/dein-name</span>).
          Ohne diesen Link gibt es hier nichts zu sehen.
        </p>
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 text-sm text-steel-500 hover:text-steel-700 underline"
        >
          <ShieldCheck size={15} /> Admin-Login
        </Link>
      </div>
    </main>
  );
}

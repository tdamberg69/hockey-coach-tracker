"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import type { Coach, Entry } from "@/lib/db";
import { ENTRY_TYPES } from "@/lib/db";
import {
  Plus,
  Trash2,
  Pencil,
  Download,
  CalendarRange,
  AlertTriangle,
} from "lucide-react";

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}
function firstOfMonthStr(): string {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10);
}
function formatDateDE(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}

async function apiFetch(url: string, options?: RequestInit) {
  const res = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Anfrage fehlgeschlagen (${res.status})`);
  }
  return res.json();
}

export default function CoachPage() {
  const params = useParams();
  const urlKey = params.urlKey as string;

  const [coach, setCoach] = useState<Coach | null>(null);
  const [coachError, setCoachError] = useState<string | null>(null);
  const [loadingCoach, setLoadingCoach] = useState(true);

  const [entries, setEntries] = useState<Entry[]>([]);
  const [loadingEntries, setLoadingEntries] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [from, setFrom] = useState(firstOfMonthStr());
  const [to, setTo] = useState(todayStr());

  // Neuer Eintrag
  const [newDate, setNewDate] = useState(todayStr());
  const [newTypes, setNewTypes] = useState<Set<string>>(new Set());
  const [newTeam, setNewTeam] = useState("");
  const [newNote, setNewNote] = useState("");
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  // Bearbeiten
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState("");
  const [editTypes, setEditTypes] = useState<Set<string>>(new Set());
  const [editTeam, setEditTeam] = useState("");
  const [editNote, setEditNote] = useState("");
  const [saving, setSaving] = useState(false);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);

  useEffect(() => {
    async function loadCoach() {
      setLoadingCoach(true);
      try {
        const data = await apiFetch(`/api/coach/${urlKey}`);
        setCoach(data);
        setCoachError(null);
      } catch (err: any) {
        setCoachError(err.message);
      }
      setLoadingCoach(false);
    }
    loadCoach();
  }, [urlKey]);

  async function fetchEntries() {
    setLoadingEntries(true);
    try {
      const qs = new URLSearchParams({ from, to }).toString();
      const data = await apiFetch(`/api/coach/${urlKey}/entries?${qs}`);
      setEntries(data ?? []);
      setError(null);
    } catch (err: any) {
      setError(err.message);
    }
    setLoadingEntries(false);
  }

  useEffect(() => {
    if (coach) fetchEntries();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coach, from, to]);

  function toggleNewType(t: string) {
    const next = new Set(newTypes);
    next.has(t) ? next.delete(t) : next.add(t);
    setNewTypes(next);
  }
  function toggleEditType(t: string) {
    const next = new Set(editTypes);
    next.has(t) ? next.delete(t) : next.add(t);
    setEditTypes(next);
  }

  async function addEntry(e: React.FormEvent) {
    e.preventDefault();
    setAddError(null);
    if (!newDate) {
      setAddError("Datum ist ein Pflichtfeld.");
      return;
    }
    if (newTypes.size === 0) {
      setAddError("Mindestens eine Art muss ausgewählt sein.");
      return;
    }
    setAdding(true);
    try {
      await apiFetch(`/api/coach/${urlKey}/entries`, {
        method: "POST",
        body: JSON.stringify({
          entry_date: newDate,
          types: Array.from(newTypes),
          team: newTeam.trim() || null,
          note: newNote.trim() || null,
        }),
      });
      setNewDate(todayStr());
      setNewTypes(new Set());
      setNewTeam("");
      setNewNote("");
      fetchEntries();
    } catch (err: any) {
      setAddError(err.message);
    }
    setAdding(false);
  }

  function startEdit(entry: Entry) {
    setEditingId(entry.id);
    setEditDate(entry.entry_date.slice(0, 10));
    setEditTypes(new Set(entry.types));
    setEditTeam(entry.team ?? "");
    setEditNote(entry.note ?? "");
  }
  function cancelEdit() {
    setEditingId(null);
  }

  async function saveEdit(id: string) {
    if (editTypes.size === 0) return;
    setSaving(true);
    try {
      await apiFetch(`/api/coach/${urlKey}/entries/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          entry_date: editDate,
          types: Array.from(editTypes),
          team: editTeam.trim() || null,
          note: editNote.trim() || null,
        }),
      });
      cancelEdit();
      fetchEntries();
    } catch (err: any) {
      setError(err.message);
    }
    setSaving(false);
  }

  async function deleteEntry(id: string) {
    setConfirmDeleteId(null);
    setEntries((prev) => prev.filter((e) => e.id !== id));
    try {
      await apiFetch(`/api/coach/${urlKey}/entries/${id}`, { method: "DELETE" });
    } catch (err: any) {
      setError(err.message);
      fetchEntries();
    }
  }

  async function deleteAllInRange() {
    setConfirmDeleteAll(false);
    try {
      const qs = new URLSearchParams({ from, to }).toString();
      await apiFetch(`/api/coach/${urlKey}/entries?${qs}`, { method: "DELETE" });
      fetchEntries();
    } catch (err: any) {
      setError(err.message);
    }
  }

  function downloadCsv() {
    const header = ["Datum", "Art", "Mannschaft", "Bemerkung"];
    const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const lines = [header.map(escape).join(";")];
    for (const e of entries) {
      lines.push(
        [
          formatDateDE(e.entry_date.slice(0, 10)),
          e.types.join(", "),
          e.team ?? "",
          e.note ?? "",
        ]
          .map(escape)
          .join(";")
      );
    }
    const csv = "\uFEFF" + lines.join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `einsaetze_${from}_bis_${to}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const totalCount = entries.length;

  if (loadingCoach) {
    return (
      <main className="min-h-screen flex items-center justify-center gap-2 text-steel-500">
        <span className="spinner" /> Lade…
      </main>
    );
  }
  if (coachError || !coach) {
    return (
      <main className="min-h-screen flex items-center justify-center px-5">
        <div className="max-w-sm text-center animate-fade-in-up">
          <AlertTriangle className="mx-auto mb-3 text-alert" size={28} />
          <h1 className="font-display text-2xl font-semibold mb-2">
            Ungültiger Link
          </h1>
          <p className="text-steel-700/70 text-sm">
            Für diesen Link wurde kein Coach gefunden. Bitte prüfe die URL oder
            wende dich an den Admin.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen max-w-5xl mx-auto px-4 sm:px-5 py-8 md:py-14 animate-fade-in">
      <header className="mb-8">
        <p className="font-mono text-xs tracking-widest uppercase text-steel-500 mb-1">
          Hockey Coach Tracker
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold leading-tight">
          Hallo, {coach.name}
        </h1>
      </header>

      {error && (
        <div className="mb-6 rounded-card border border-alert/30 bg-alert/10 px-4 py-3 text-sm text-alert animate-fade-in-up">
          Fehler: {error}
        </div>
      )}

      <div className="grid md:grid-cols-[320px_1fr] gap-6 md:gap-8">
        {/* Neuer Eintrag */}
        <aside>
          <section className="bg-steel-50 border border-steel-100 rounded-card p-4 md:sticky md:top-8">
            <h2 className="font-display text-xl font-semibold mb-3 flex items-center gap-1.5">
              <Plus size={19} /> Neuer Eintrag
            </h2>
            <form onSubmit={addEntry} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-steel-700/70 mb-1">
                  Datum *
                </label>
                <input
                  type="date"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full rounded-card border border-steel-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-steel-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-steel-700/70 mb-1">
                  Art (mind. eine auswählen) *
                </label>
                <div className="flex flex-wrap gap-2">
                  {ENTRY_TYPES.map((t) => (
                    <label
                      key={t}
                      className={`flex items-center gap-1.5 text-xs font-mono px-2.5 py-1.5 rounded-full border cursor-pointer select-none ${
                        newTypes.has(t)
                          ? "bg-steel-700 text-white border-steel-700 scale-105"
                          : "bg-white text-steel-700/70 border-steel-300 hover:border-steel-500"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={newTypes.has(t)}
                        onChange={() => toggleNewType(t)}
                        className="sr-only"
                      />
                      {t}
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-steel-700/70 mb-1">
                  Mannschaft
                </label>
                <input
                  value={newTeam}
                  onChange={(e) => setNewTeam(e.target.value)}
                  placeholder="optional"
                  className="w-full rounded-card border border-steel-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-steel-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-steel-700/70 mb-1">
                  Bemerkung
                </label>
                <textarea
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="optional"
                  rows={2}
                  className="w-full rounded-card border border-steel-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-steel-500"
                />
              </div>
              {addError && (
                <p className="text-xs text-alert">{addError}</p>
              )}
              <button
                type="submit"
                disabled={adding}
                className="w-full rounded-card bg-amber-500 text-rink text-sm font-semibold py-2 hover:bg-amber-400 hover:shadow-md transition-all disabled:opacity-40"
              >
                {adding ? "Speichern…" : "Eintrag speichern"}
              </button>
            </form>
          </section>
        </aside>

        {/* Liste */}
        <section>
          <div className="flex flex-wrap items-end gap-3 mb-5">
            <div>
              <label className="block text-xs font-medium text-steel-700/70 mb-1">
                Von
              </label>
              <input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="rounded-card border border-steel-300 bg-white px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-steel-700/70 mb-1">
                Bis
              </label>
              <input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="rounded-card border border-steel-300 bg-white px-3 py-1.5 text-sm"
              />
            </div>
            <div className="flex-1" />
            <button
              onClick={downloadCsv}
              disabled={totalCount === 0}
              className="flex items-center gap-1.5 rounded-card border border-steel-300 bg-white text-sm font-medium px-3 py-1.5 hover:bg-steel-100 disabled:opacity-40"
            >
              <Download size={15} /> CSV
            </button>
            {confirmDeleteAll ? (
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-alert font-medium">
                  Alle {totalCount} Einträge löschen?
                </span>
                <button
                  onClick={deleteAllInRange}
                  className="rounded-card bg-alert text-white text-xs font-medium px-2.5 py-1.5 hover:bg-alert/80"
                >
                  Ja, löschen
                </button>
                <button
                  onClick={() => setConfirmDeleteAll(false)}
                  className="rounded-card border border-steel-300 text-xs font-medium px-2.5 py-1.5 hover:bg-steel-100"
                >
                  Abbrechen
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmDeleteAll(true)}
                disabled={totalCount === 0}
                className="flex items-center gap-1.5 rounded-card border border-alert/40 text-alert text-sm font-medium px-3 py-1.5 hover:bg-alert/10 disabled:opacity-40"
              >
                <Trash2 size={15} /> Liste löschen
              </button>
            )}
          </div>

          <p className="font-mono text-[11px] uppercase tracking-widest text-steel-500 mb-2 flex items-center gap-1.5">
            <CalendarRange size={13} /> {totalCount} Eintrag/Einträge im Zeitraum
          </p>

          {loadingEntries ? (
            <p className="text-steel-500 text-sm flex items-center gap-2">
              <span className="spinner" /> Lade…
            </p>
          ) : entries.length === 0 ? (
            <p className="text-steel-500 text-sm">
              Keine Einträge in diesem Zeitraum.
            </p>
          ) : (
            <ul className="space-y-2">
              {entries.map((entry, idx) =>
                editingId === entry.id ? (
                  <li
                    key={entry.id}
                    className="bg-white border-2 border-steel-500 rounded-card px-4 py-3 space-y-2.5"
                  >
                    <div className="flex flex-wrap gap-2 items-end">
                      <div>
                        <label className="block text-xs text-steel-700/60 mb-0.5">
                          Datum
                        </label>
                        <input
                          type="date"
                          value={editDate}
                          onChange={(e) => setEditDate(e.target.value)}
                          className="rounded-card border border-steel-300 px-2.5 py-1.5 text-sm"
                        />
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {ENTRY_TYPES.map((t) => (
                          <label
                            key={t}
                            className={`flex items-center gap-1 text-xs font-mono px-2 py-1 rounded-full border cursor-pointer select-none ${
                              editTypes.has(t)
                                ? "bg-steel-700 text-white border-steel-700"
                                : "bg-white text-steel-700/70 border-steel-300"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={editTypes.has(t)}
                              onChange={() => toggleEditType(t)}
                              className="sr-only"
                            />
                            {t}
                          </label>
                        ))}
                      </div>
                    </div>
                    <input
                      value={editTeam}
                      onChange={(e) => setEditTeam(e.target.value)}
                      placeholder="Mannschaft"
                      className="w-full rounded-card border border-steel-300 px-3 py-1.5 text-sm"
                    />
                    <textarea
                      value={editNote}
                      onChange={(e) => setEditNote(e.target.value)}
                      placeholder="Bemerkung"
                      rows={2}
                      className="w-full rounded-card border border-steel-300 px-3 py-1.5 text-sm"
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => saveEdit(entry.id)}
                        disabled={saving || editTypes.size === 0}
                        className="rounded-card bg-steel-700 text-white text-xs font-medium px-3 py-1.5 hover:bg-steel-900 disabled:opacity-40"
                      >
                        {saving ? "Speichern…" : "Speichern"}
                      </button>
                      <button
                        onClick={cancelEdit}
                        className="rounded-card border border-steel-300 text-xs font-medium px-3 py-1.5 hover:bg-steel-100"
                      >
                        Abbrechen
                      </button>
                    </div>
                  </li>
                ) : (
                  <li
                    key={entry.id}
                    style={{ animationDelay: `${Math.min(idx, 12) * 40}ms` }}
                    className="entry-card animate-fade-in-up flex flex-wrap items-center justify-between gap-2 bg-white border border-steel-100 rounded-card px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="font-medium font-mono text-sm">
                        {formatDateDE(entry.entry_date.slice(0, 10))}
                      </p>
                      <div className="flex flex-wrap gap-1 mt-1 items-center">
                        {entry.types.map((t) => (
                          <span
                            key={t}
                            className="font-mono text-[10px] px-1.5 py-0.5 bg-steel-100 text-steel-700 rounded-full"
                          >
                            {t}
                          </span>
                        ))}
                        {entry.team && (
                          <span className="text-xs text-steel-700/70 break-words">
                            · {entry.team}
                          </span>
                        )}
                        {entry.note && (
                          <span className="text-xs text-steel-700/50 break-words">
                            · {entry.note}
                          </span>
                        )}
                      </div>
                    </div>

                    {confirmDeleteId === entry.id ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-xs text-alert font-medium mr-1">
                          Wirklich löschen?
                        </span>
                        <button
                          onClick={() => deleteEntry(entry.id)}
                          className="rounded-card bg-alert text-white text-xs font-medium px-2.5 py-1 hover:bg-alert/80"
                        >
                          Löschen
                        </button>
                        <button
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-card border border-steel-300 text-xs font-medium px-2.5 py-1 hover:bg-steel-100"
                        >
                          Abbrechen
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => startEdit(entry)}
                          title="Bearbeiten"
                          className="p-2 rounded-full hover:bg-steel-100 text-steel-700/70"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          onClick={() => setConfirmDeleteId(entry.id)}
                          title="Löschen"
                          className="p-2 rounded-full hover:bg-alert/10 text-alert"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    )}
                  </li>
                )
              )}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}

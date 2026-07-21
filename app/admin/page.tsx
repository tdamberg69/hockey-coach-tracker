"use client";

import { useEffect, useMemo, useState } from "react";
import type { Coach, EntryWithCoach } from "@/lib/db";
import { ENTRY_TYPES } from "@/lib/db";
import {
  ShieldCheck,
  LogOut,
  Plus,
  Trash2,
  Pencil,
  Users,
  ListChecks,
  Copy,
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

export default function AdminPage() {
  const [authed, setAuthed] = useState<boolean | null>(null); // null = wird geprüft
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [tab, setTab] = useState<"coaches" | "entries">("coaches");

  const [coaches, setCoaches] = useState<Coach[]>([]);
  const [coachesError, setCoachesError] = useState<string | null>(null);

  const [newCoachName, setNewCoachName] = useState("");
  const [newCoachUrlKey, setNewCoachUrlKey] = useState("");
  const [addingCoach, setAddingCoach] = useState(false);
  const [addCoachError, setAddCoachError] = useState<string | null>(null);

  const [editingCoachId, setEditingCoachId] = useState<string | null>(null);
  const [editCoachName, setEditCoachName] = useState("");
  const [editCoachUrlKey, setEditCoachUrlKey] = useState("");
  const [savingCoach, setSavingCoach] = useState(false);
  const [editCoachError, setEditCoachError] = useState<string | null>(null);

  const [confirmDeleteCoachId, setConfirmDeleteCoachId] = useState<string | null>(
    null
  );

  const [entries, setEntries] = useState<EntryWithCoach[]>([]);
  const [entriesError, setEntriesError] = useState<string | null>(null);
  const [loadingEntries, setLoadingEntries] = useState(false);
  const [from, setFrom] = useState(firstOfMonthStr());
  const [to, setTo] = useState(todayStr());
  const [coachFilter, setCoachFilter] = useState<string>("");

  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [editEntryDate, setEditEntryDate] = useState("");
  const [editEntryTypes, setEditEntryTypes] = useState<Set<string>>(new Set());
  const [editEntryTeam, setEditEntryTeam] = useState("");
  const [editEntryNote, setEditEntryNote] = useState("");
  const [savingEntry, setSavingEntry] = useState(false);

  const [confirmDeleteEntryId, setConfirmDeleteEntryId] = useState<string | null>(
    null
  );
  const [confirmDeleteAllEntries, setConfirmDeleteAllEntries] = useState(false);

  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function checkAuth() {
    try {
      await apiFetch("/api/admin/coaches");
      setAuthed(true);
    } catch {
      setAuthed(false);
    }
  }

  useEffect(() => {
    checkAuth();
  }, []);

  async function fetchCoaches() {
    try {
      const data = await apiFetch("/api/admin/coaches");
      setCoaches(data ?? []);
      setCoachesError(null);
    } catch (err: any) {
      setCoachesError(err.message);
    }
  }

  async function fetchEntries() {
    setLoadingEntries(true);
    try {
      const qs = new URLSearchParams({ from, to });
      if (coachFilter) qs.set("coach_id", coachFilter);
      const data = await apiFetch(`/api/admin/entries?${qs.toString()}`);
      setEntries(data ?? []);
      setEntriesError(null);
    } catch (err: any) {
      setEntriesError(err.message);
    }
    setLoadingEntries(false);
  }

  useEffect(() => {
    if (authed) {
      fetchCoaches();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authed]);

  useEffect(() => {
    if (authed && tab === "entries") fetchEntries();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authed, tab, from, to, coachFilter]);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError(null);
    try {
      await apiFetch("/api/admin/login", {
        method: "POST",
        body: JSON.stringify({ password }),
      });
      setAuthed(true);
      setPassword("");
    } catch (err: any) {
      setLoginError(err.message);
    }
    setLoggingIn(false);
  }

  async function logout() {
    await apiFetch("/api/admin/logout", { method: "POST" });
    setAuthed(false);
  }

  async function addCoach(e: React.FormEvent) {
    e.preventDefault();
    setAddCoachError(null);
    if (!newCoachName.trim() || !newCoachUrlKey.trim()) {
      setAddCoachError("Name und URL-Parameter sind Pflichtfelder.");
      return;
    }
    setAddingCoach(true);
    try {
      await apiFetch("/api/admin/coaches", {
        method: "POST",
        body: JSON.stringify({
          name: newCoachName.trim(),
          url_key: newCoachUrlKey.trim(),
        }),
      });
      setNewCoachName("");
      setNewCoachUrlKey("");
      fetchCoaches();
    } catch (err: any) {
      setAddCoachError(err.message);
    }
    setAddingCoach(false);
  }

  function startEditCoach(c: Coach) {
    setEditingCoachId(c.id);
    setEditCoachName(c.name);
    setEditCoachUrlKey(c.url_key);
    setEditCoachError(null);
  }

  async function saveEditCoach(id: string) {
    setSavingCoach(true);
    setEditCoachError(null);
    try {
      await apiFetch(`/api/admin/coaches/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: editCoachName.trim(),
          url_key: editCoachUrlKey.trim(),
        }),
      });
      setEditingCoachId(null);
      fetchCoaches();
    } catch (err: any) {
      setEditCoachError(err.message);
    }
    setSavingCoach(false);
  }

  async function deleteCoach(id: string) {
    setConfirmDeleteCoachId(null);
    setCoaches((prev) => prev.filter((c) => c.id !== id));
    try {
      await apiFetch(`/api/admin/coaches/${id}`, { method: "DELETE" });
    } catch (err: any) {
      setCoachesError(err.message);
      fetchCoaches();
    }
  }

  function startEditEntry(e: EntryWithCoach) {
    setEditingEntryId(e.id);
    setEditEntryDate(e.entry_date.slice(0, 10));
    setEditEntryTypes(new Set(e.types));
    setEditEntryTeam(e.team ?? "");
    setEditEntryNote(e.note ?? "");
  }

  async function saveEditEntry(id: string) {
    if (editEntryTypes.size === 0) return;
    setSavingEntry(true);
    try {
      await apiFetch(`/api/admin/entries/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          entry_date: editEntryDate,
          types: Array.from(editEntryTypes),
          team: editEntryTeam.trim() || null,
          note: editEntryNote.trim() || null,
        }),
      });
      setEditingEntryId(null);
      fetchEntries();
    } catch (err: any) {
      setEntriesError(err.message);
    }
    setSavingEntry(false);
  }

  async function deleteEntry(id: string) {
    setConfirmDeleteEntryId(null);
    setEntries((prev) => prev.filter((e) => e.id !== id));
    try {
      await apiFetch(`/api/admin/entries/${id}`, { method: "DELETE" });
    } catch (err: any) {
      setEntriesError(err.message);
      fetchEntries();
    }
  }

  async function deleteAllFilteredEntries() {
    setConfirmDeleteAllEntries(false);
    try {
      const qs = new URLSearchParams({ from, to });
      if (coachFilter) qs.set("coach_id", coachFilter);
      await apiFetch(`/api/admin/entries?${qs.toString()}`, { method: "DELETE" });
      fetchEntries();
    } catch (err: any) {
      setEntriesError(err.message);
    }
  }

  function copyLink(urlKey: string, id: string) {
    const url = `${window.location.origin}/c/${urlKey}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    });
  }

  if (authed === null) {
    return (
      <main className="min-h-screen flex items-center justify-center text-steel-500">
        Lade…
      </main>
    );
  }

  if (!authed) {
    return (
      <main className="min-h-screen flex items-center justify-center px-5">
        <div className="max-w-sm w-full bg-white border border-steel-100 rounded-card p-6 animate-pop-in">
          <div className="flex items-center gap-2 text-steel-700 mb-4">
            <ShieldCheck size={20} />
            <h1 className="font-display text-2xl font-semibold">Admin-Login</h1>
          </div>
          <form onSubmit={login} className="space-y-3">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Passwort"
              autoFocus
              className="w-full rounded-card border border-steel-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-steel-500"
            />
            {loginError && <p className="text-xs text-alert">{loginError}</p>}
            <button
              type="submit"
              disabled={loggingIn || !password}
              className="w-full rounded-card bg-steel-700 text-white text-sm font-medium py-2 hover:bg-steel-900 disabled:opacity-40"
            >
              {loggingIn ? "Prüfe…" : "Einloggen"}
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen max-w-5xl mx-auto px-4 sm:px-5 py-8 md:py-14 animate-fade-in">
      <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-xs tracking-widest uppercase text-steel-500 mb-1">
            Hockey Coach Tracker
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold leading-tight">
            Admin
          </h1>
        </div>
        <button
          onClick={logout}
          className="flex items-center gap-1.5 text-sm text-steel-700/70 hover:text-steel-900 hover:bg-steel-100 border border-steel-300 rounded-card px-3 py-1.5"
        >
          <LogOut size={15} /> Logout
        </button>
      </header>

      <div className="flex flex-wrap gap-1 mb-6 font-mono text-xs uppercase tracking-wide">
        <button
          onClick={() => setTab("coaches")}
          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border ${
            tab === "coaches"
              ? "bg-rink text-ice border-rink"
              : "border-steel-300 text-steel-700/60 hover:border-steel-500"
          }`}
        >
          <Users size={13} /> Coaches ({coaches.length})
        </button>
        <button
          onClick={() => setTab("entries")}
          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border ${
            tab === "entries"
              ? "bg-rink text-ice border-rink"
              : "border-steel-300 text-steel-700/60 hover:border-steel-500"
          }`}
        >
          <ListChecks size={13} /> Alle Einträge
        </button>
      </div>

      {tab === "coaches" ? (
        <div className="grid md:grid-cols-[300px_1fr] gap-8">
          <section className="bg-steel-50 border border-steel-100 rounded-card p-4 h-fit">
            <h2 className="font-display text-lg font-semibold mb-3 flex items-center gap-1.5">
              <Plus size={17} /> Neuer Coach
            </h2>
            <form onSubmit={addCoach} className="space-y-2.5">
              <input
                value={newCoachName}
                onChange={(e) => setNewCoachName(e.target.value)}
                placeholder="Klarname, z.B. Max Mustermann"
                className="w-full rounded-card border border-steel-300 bg-white px-3 py-2 text-sm"
              />
              <input
                value={newCoachUrlKey}
                onChange={(e) => setNewCoachUrlKey(e.target.value)}
                placeholder="URL-Parameter, z.B. max-m"
                className="w-full rounded-card border border-steel-300 bg-white px-3 py-2 text-sm font-mono"
              />
              {addCoachError && (
                <p className="text-xs text-alert">{addCoachError}</p>
              )}
              <button
                type="submit"
                disabled={addingCoach}
                className="w-full rounded-card bg-steel-700 text-white text-sm font-medium py-2 hover:bg-steel-900 disabled:opacity-40"
              >
                {addingCoach ? "Anlegen…" : "Coach anlegen"}
              </button>
            </form>
          </section>

          <section>
            {coachesError && (
              <p className="text-sm text-alert mb-3">Fehler: {coachesError}</p>
            )}
            {coaches.length === 0 ? (
              <p className="text-sm text-steel-500">Noch keine Coaches angelegt.</p>
            ) : (
              <ul className="space-y-2">
                {coaches.map((c, idx) =>
                  editingCoachId === c.id ? (
                    <li
                      key={c.id}
                      className="bg-white border-2 border-steel-500 rounded-card px-4 py-3 space-y-2"
                    >
                      <input
                        value={editCoachName}
                        onChange={(e) => setEditCoachName(e.target.value)}
                        className="w-full rounded-card border border-steel-300 px-3 py-1.5 text-sm"
                      />
                      <input
                        value={editCoachUrlKey}
                        onChange={(e) => setEditCoachUrlKey(e.target.value)}
                        className="w-full rounded-card border border-steel-300 px-3 py-1.5 text-sm font-mono"
                      />
                      {editCoachError && (
                        <p className="text-xs text-alert">{editCoachError}</p>
                      )}
                      <div className="flex gap-2">
                        <button
                          onClick={() => saveEditCoach(c.id)}
                          disabled={savingCoach}
                          className="rounded-card bg-steel-700 text-white text-xs font-medium px-3 py-1.5 hover:bg-steel-900 disabled:opacity-40"
                        >
                          {savingCoach ? "Speichern…" : "Speichern"}
                        </button>
                        <button
                          onClick={() => setEditingCoachId(null)}
                          className="rounded-card border border-steel-300 text-xs font-medium px-3 py-1.5 hover:bg-steel-100"
                        >
                          Abbrechen
                        </button>
                      </div>
                    </li>
                  ) : (
                    <li
                      key={c.id}
                      style={{ animationDelay: `${Math.min(idx, 12) * 40}ms` }}
                      className="entry-card animate-fade-in-up flex flex-wrap items-center justify-between gap-2 bg-white border border-steel-100 rounded-card px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="font-medium">{c.name}</p>
                        <button
                          onClick={() => copyLink(c.url_key, c.id)}
                          className="flex items-center gap-1 text-xs font-mono text-steel-500 hover:text-steel-700 mt-0.5"
                          title="Link kopieren"
                        >
                          /c/{c.url_key} <Copy size={11} />
                          {copiedId === c.id && (
                            <span className="text-steel-700 animate-fade-in">kopiert!</span>
                          )}
                        </button>
                      </div>

                      {confirmDeleteCoachId === c.id ? (
                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <span className="text-xs text-alert font-medium mr-1">
                            Inkl. aller Einträge löschen?
                          </span>
                          <button
                            onClick={() => deleteCoach(c.id)}
                            className="rounded-card bg-alert text-white text-xs font-medium px-2.5 py-1 hover:bg-alert/80"
                          >
                            Löschen
                          </button>
                          <button
                            onClick={() => setConfirmDeleteCoachId(null)}
                            className="rounded-card border border-steel-300 text-xs font-medium px-2.5 py-1 hover:bg-steel-100"
                          >
                            Abbrechen
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => startEditCoach(c)}
                            title="Bearbeiten"
                            className="p-2 rounded-full hover:bg-steel-100 text-steel-700/70"
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            onClick={() => setConfirmDeleteCoachId(c.id)}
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
      ) : (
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
            <div>
              <label className="block text-xs font-medium text-steel-700/70 mb-1">
                Coach
              </label>
              <select
                value={coachFilter}
                onChange={(e) => setCoachFilter(e.target.value)}
                className="rounded-card border border-steel-300 bg-white px-3 py-1.5 text-sm"
              >
                <option value="">Alle</option>
                {coaches.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex-1" />
            {confirmDeleteAllEntries ? (
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-alert font-medium">
                  Alle {entries.length} angezeigten Einträge löschen?
                </span>
                <button
                  onClick={deleteAllFilteredEntries}
                  className="rounded-card bg-alert text-white text-xs font-medium px-2.5 py-1.5 hover:bg-alert/80"
                >
                  Ja, löschen
                </button>
                <button
                  onClick={() => setConfirmDeleteAllEntries(false)}
                  className="rounded-card border border-steel-300 text-xs font-medium px-2.5 py-1.5 hover:bg-steel-100"
                >
                  Abbrechen
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmDeleteAllEntries(true)}
                disabled={entries.length === 0}
                className="flex items-center gap-1.5 rounded-card border border-alert/40 text-alert text-sm font-medium px-3 py-1.5 hover:bg-alert/10 disabled:opacity-40"
              >
                <Trash2 size={15} /> Angezeigte Liste löschen
              </button>
            )}
          </div>

          {entriesError && (
            <p className="text-sm text-alert mb-3">Fehler: {entriesError}</p>
          )}

          {loadingEntries ? (
            <p className="text-sm text-steel-500 flex items-center gap-2">
              <span className="spinner" /> Lade…
            </p>
          ) : entries.length === 0 ? (
            <p className="text-sm text-steel-500">
              Keine Einträge in diesem Zeitraum.
            </p>
          ) : (
            <ul className="space-y-2">
              {entries.map((entry, idx) =>
                editingEntryId === entry.id ? (
                  <li
                    key={entry.id}
                    className="bg-white border-2 border-steel-500 rounded-card px-4 py-3 space-y-2.5"
                  >
                    <p className="text-xs font-mono text-steel-500">
                      {entry.coach_name}
                    </p>
                    <div className="flex flex-wrap gap-2 items-end">
                      <input
                        type="date"
                        value={editEntryDate}
                        onChange={(e) => setEditEntryDate(e.target.value)}
                        className="rounded-card border border-steel-300 px-2.5 py-1.5 text-sm"
                      />
                      <div className="flex flex-wrap gap-1.5">
                        {ENTRY_TYPES.map((t) => (
                          <label
                            key={t}
                            className={`flex items-center gap-1 text-xs font-mono px-2 py-1 rounded-full border cursor-pointer select-none ${
                              editEntryTypes.has(t)
                                ? "bg-steel-700 text-white border-steel-700"
                                : "bg-white text-steel-700/70 border-steel-300"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={editEntryTypes.has(t)}
                              onChange={() => {
                                const next = new Set(editEntryTypes);
                                next.has(t) ? next.delete(t) : next.add(t);
                                setEditEntryTypes(next);
                              }}
                              className="sr-only"
                            />
                            {t}
                          </label>
                        ))}
                      </div>
                    </div>
                    <input
                      value={editEntryTeam}
                      onChange={(e) => setEditEntryTeam(e.target.value)}
                      placeholder="Mannschaft"
                      className="w-full rounded-card border border-steel-300 px-3 py-1.5 text-sm"
                    />
                    <textarea
                      value={editEntryNote}
                      onChange={(e) => setEditEntryNote(e.target.value)}
                      placeholder="Bemerkung"
                      rows={2}
                      className="w-full rounded-card border border-steel-300 px-3 py-1.5 text-sm"
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => saveEditEntry(entry.id)}
                        disabled={savingEntry || editEntryTypes.size === 0}
                        className="rounded-card bg-steel-700 text-white text-xs font-medium px-3 py-1.5 hover:bg-steel-900 disabled:opacity-40"
                      >
                        {savingEntry ? "Speichern…" : "Speichern"}
                      </button>
                      <button
                        onClick={() => setEditingEntryId(null)}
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
                        <span className="text-steel-500 font-sans font-normal ml-2">
                          {entry.coach_name}
                        </span>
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

                    {confirmDeleteEntryId === entry.id ? (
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
                          onClick={() => setConfirmDeleteEntryId(null)}
                          className="rounded-card border border-steel-300 text-xs font-medium px-2.5 py-1 hover:bg-steel-100"
                        >
                          Abbrechen
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => startEditEntry(entry)}
                          title="Bearbeiten"
                          className="p-2 rounded-full hover:bg-steel-100 text-steel-700/70"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          onClick={() => setConfirmDeleteEntryId(entry.id)}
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
      )}
    </main>
  );
}

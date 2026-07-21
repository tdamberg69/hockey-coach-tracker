# Hockey Coach Tracker

Erfassung von Trainingseinheiten, Coachings, Schiedsrichter-Einsätzen und
Sonstigem für die Abrechnung von Hockey-Coaches. Mehrere Coaches nutzen die
App über einen persönlichen Link (kein Passwort), ein Admin verwaltet die
Coaches über einen passwortgeschützten Bereich und sieht/bearbeitet alle
Einträge.

Kosten: **0 €** bei üblicher Nutzung (Vercel Hobby + Neon Free Tier).

## 1. Datenbank: gleiches Neon-Projekt wie die Rezept-App

Diese App nutzt bewusst **dieselbe Neon-Datenbank** wie ein eventuell
vorhandenes anderes Projekt - nur mit eigenen, neuen Tabellen
(`hockey_coaches`, `hockey_entries`). Es gibt keinen Konflikt mit
bestehenden Tabellen wie z.B. `recipes`.

1. Im Neon-Dashboard das (bestehende oder neue) Projekt öffnen.
2. Im **SQL Editor** den Inhalt von `neon-hockey-schema.sql` ausführen.
3. Die **Connection String** des Projekts kopieren (falls du sie nicht
   schon aus einem anderen Projekt hast) - das ist dein `DATABASE_URL`.

## 2. Admin-Passwort festlegen

Wähle ein Passwort deiner Wahl (muss nirgends vorher registriert werden,
wird einfach als Umgebungsvariable gesetzt). Das wird `ADMIN_PASSWORD`.

## 3. Lokal einrichten (optional, zum Testen)

```bash
npm install
cp .env.local.example .env.local
# .env.local mit echter Neon Connection String und deinem Admin-Passwort befüllen
npm run dev
```

Läuft dann unter http://localhost:3000

## 4. Deployment auf Vercel (kostenlos)

1. Dieses Projekt in ein **eigenes, neues** GitHub-Repository pushen
   (Dateien direkt im Root, nicht in einem Unterordner).
2. Auf vercel.com → "Add New Project" → das Repo auswählen.
3. Framework Preset sollte automatisch "Next.js" erkennen.
4. Unter **Environment Variables** eintragen:
   - `DATABASE_URL` = deine Neon Connection String
   - `ADMIN_PASSWORD` = dein gewähltes Admin-Passwort
5. Deploy klicken.

## 5. Erste Schritte nach dem Deployment

1. Auf `https://deine-app.vercel.app/admin` gehen, mit `ADMIN_PASSWORD`
   einloggen.
2. Unter "Coaches" einen neuen Coach anlegen: Klarname + freier
   URL-Parameter (z.B. `max-m`).
3. Den Link `https://deine-app.vercel.app/c/max-m` an den jeweiligen Coach
   weitergeben - fertig, kein Login für den Coach nötig.

## Wie die Sicherheit funktioniert (bewusst einfach gehalten)

- **Coaches**: Zugriff nur über den (vom Admin frei vergebenen) URL-Parameter.
  Keine "echte" Zugriffskontrolle, sondern wie ein geteilter Link - für den
  Zweck (interne Abrechnung, keine sensiblen Daten) ausreichend.
- **Admin**: Passwortgeschützt über einen Cookie, der aus dem Passwort
  abgeleitet wird (kein Klartext-Speichern, kein Session-Store in der DB
  nötig). Bei Passwort-Änderung (neue `ADMIN_PASSWORD`-Umgebungsvariable)
  werden alle bestehenden Admin-Sessions automatisch ungültig.

## Was die App kann

**Coach-Ansicht (`/c/dein-parameter`)**
- Neuen Eintrag anlegen: Datum (Pflicht), Art als Checkboxen - mindestens
  eine von Training/Coaching/Schiedsrichter/Sonstiges (Pflicht), Mannschaft
  (optional), Bemerkung (optional)
- Zeitraum wählen (Von/Bis) und die eigenen Einträge in diesem Zeitraum
  als Liste sehen
- Einzelnen Eintrag bearbeiten oder löschen (mit Sicherheitsabfrage)
- Komplette angezeigte Liste löschen (mit Sicherheitsabfrage)
- Liste als CSV herunterladen (Excel-kompatibel, Semikolon-getrennt)

**Admin-Ansicht (`/admin`)**
- Coaches anlegen, deren Klarnamen und URL-Parameter ändern, Coaches
  löschen (löscht auch deren Einträge)
- Einträge **aller** Coaches sehen, nach Zeitraum und/oder Coach filtern,
  bearbeiten und löschen

# Hörboxd – Drei Fragezeichen Listening Club

Eine von Letterboxd inspirierte Website für die Hörspiele von „Die drei ???“: Folgen eintragen, bewerten, rezensieren und mit anderen Fans teilen.

## Technik

- **Oberfläche:** React 19 mit [TanStack Start](https://tanstack.com/start), Vite und Tailwind CSS
- **Datenbank & Login:** [Supabase](https://supabase.com) (Projekt `ucunobvabbsermcmogaq`)
- **Hosting:** Vercel (jeder Pull Request bekommt automatisch eine Vorschau)

## Lokal starten

```sh
bun install
bun run dev
```

Danach läuft die Seite unter http://127.0.0.1:8080.

## Datenbank

Das Datenbankschema liegt in `drizzle/migrations/`. Für ein neues Supabase-Projekt führt man die SQL-Dateien der Reihe nach im SQL Editor aus.

## Umgebungsvariablen

Die öffentlichen Supabase-Werte stehen in `.env`. Beim Hosting (z. B. Vercel) müssen dieselben Variablen eingetragen werden:

- `VITE_SUPABASE_URL` / `SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY` / `SUPABASE_PUBLISHABLE_KEY`

## Folgendaten (dreimetadaten.de)

Die Folgen, Sprecher und Kapitel kommen von [dreimetadaten.de](https://dreimetadaten.de) (Lizenz CC BY 4.0).
Eine GitHub Action (`.github/workflows/dreimetadaten-sync.yml`) gleicht sie jede Nacht um 2:00 UTC ab.
Manuell starten: GitHub › Actions › „dreimetadaten-Abgleich“ › „Run workflow“.

Dafür braucht die Action den geheimen Supabase-Schlüssel als GitHub-Secret `SUPABASE_SECRET_KEY`.
Dieser Schlüssel gehört **nie** in den Code oder in `.env`.

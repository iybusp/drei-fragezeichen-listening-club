// Nächtlicher Abgleich: schreibt alle Folgen von dreimetadaten.de in die Supabase-Tabelle "episodes".
// Neue Folgen kommen dazu, geänderte werden aktualisiert. Gelöscht wird nichts,
// Bewertungen, Listen und Profile werden nicht angefasst.
//
// Braucht die Umgebungsvariablen SUPABASE_URL und SUPABASE_SECRET_KEY.
// Läuft automatisch über .github/workflows/dreimetadaten-sync.yml
// Lokal:  SUPABASE_URL=... SUPABASE_SECRET_KEY=... bun scripts/dreimetadaten-sync.ts [Serie.json]
import { loadSerie, toEpisodes } from "./dreimetadaten";

const url = process.env["SUPABASE_URL"];
const key = process.env["SUPABASE_SECRET_KEY"];
if (!url || !key) throw new Error("SUPABASE_URL oder SUPABASE_SECRET_KEY fehlt (GitHub: Settings > Secrets and variables > Actions).");

const json = await loadSerie(process.argv[2]);
const episodes = toEpisodes(json);

// Schutz vor kaputten Daten: lieber gar nichts schreiben als Unsinn
if (episodes.length < 200 || episodes.some((e) => !e.number || !e.title)) {
  throw new Error(`Unerwartete Daten von dreimetadaten (${episodes.length} Folgen). Abgleich abgebrochen.`);
}

const headers: Record<string, string> = {
  apikey: key,
  "Content-Type": "application/json",
  Prefer: "resolution=merge-duplicates,return=minimal",
};
// Alter "service_role"-Schlüssel (JWT) muss zusätzlich als Bearer mitgeschickt werden
if (key.startsWith("eyJ")) headers["Authorization"] = `Bearer ${key}`;

const res = await fetch(`${url.replace(/\/$/, "")}/rest/v1/episodes?on_conflict=number`, {
  method: "POST",
  headers,
  body: JSON.stringify(episodes),
});
if (!res.ok) throw new Error(`Supabase hat den Abgleich abgelehnt: HTTP ${res.status} ${await res.text()}`);

const neueste = episodes.reduce((a, b) => (b.number > a.number ? b : a));
console.log(`✅ ${episodes.length} Folgen abgeglichen (Stand dreimetadaten: ${json.dbInfo?.lastModified ?? "?"}). Neueste: ${neueste.number} ${neueste.title}`);

// Erzeugt SQL, das alle Folgen der Hauptserie aus dreimetadaten.de in die Tabelle "episodes" schreibt.
//
// Aufruf:  bun scripts/dreimetadaten-sql.ts [Serie.json] > drizzle/migrations/0002_dreimetadaten_episoden.sql
// Ohne Datei wird die aktuelle Serie.json aus dem dreimetadaten-Repository geladen.
import { loadSerie, toEpisodes } from "./dreimetadaten";

const json = await loadSerie(process.argv[2]);

const q = (v: string | null | undefined) => (v == null || v === "" ? "NULL" : `'${v.replace(/'/g, "''")}'`);
const j = (v: unknown) => (v == null ? "NULL" : `${q(JSON.stringify(v))}::jsonb`);

const rows = toEpisodes(json).map(
  (e) =>
    `(${[
      e.number,
      q(e.title),
      q(e.release_date),
      q(e.description),
      q(e.author),
      e.duration_minutes ?? "NULL",
      q(e.cover_path),
      q(e.script_author),
      j(e.speakers),
      j(e.links),
      j(e.chapters),
    ].join(",")})`,
);

console.log(`-- Alle Folgen der Hauptserie aus dreimetadaten.de (CC BY 4.0), Stand ${json.dbInfo?.lastModified ?? "unbekannt"}
-- Erzeugt mit scripts/dreimetadaten-sql.ts. Kann gefahrlos mehrfach ausgeführt werden.

ALTER TABLE public.episodes ADD COLUMN IF NOT EXISTS script_author text;
ALTER TABLE public.episodes ADD COLUMN IF NOT EXISTS speakers jsonb;
ALTER TABLE public.episodes ADD COLUMN IF NOT EXISTS links jsonb;
ALTER TABLE public.episodes ADD COLUMN IF NOT EXISTS chapters jsonb;

INSERT INTO public.episodes (number,title,release_date,description,author,duration_minutes,cover_path,script_author,speakers,links,chapters) VALUES
${rows.join(",\n")}
ON CONFLICT (number) DO UPDATE SET
  title = EXCLUDED.title,
  release_date = EXCLUDED.release_date,
  description = EXCLUDED.description,
  author = EXCLUDED.author,
  duration_minutes = EXCLUDED.duration_minutes,
  cover_path = EXCLUDED.cover_path,
  script_author = EXCLUDED.script_author,
  speakers = EXCLUDED.speakers,
  links = EXCLUDED.links,
  chapters = EXCLUDED.chapters;`);

// Erzeugt SQL, das alle Folgen der Hauptserie aus dreimetadaten.de in die Tabelle "episodes" schreibt.
// Daten: dreimetadaten.de (CC BY 4.0), https://github.com/YourMJK/dreimetadaten
//
// Aufruf:  bun scripts/dreimetadaten-sql.ts [Serie.json] > drizzle/migrations/0003_dreimetadaten_episoden.sql
// Ohne Datei wird die aktuelle Serie.json aus dem dreimetadaten-Repository geladen.

type Sprechrolle = { rolle: string; sprecher: string; pseudonym?: string };
type Folge = {
  nummer: number | string;
  titel: string;
  autor?: string;
  hörspielskriptautor?: string;
  beschreibung?: string;
  gesamtbeschreibung?: string;
  kurzbeschreibung?: string;
  veröffentlichungsdatum?: string;
  gesamtdauer?: number | string;
  sprechrollen?: Sprechrolle[];
  links?: Record<string, string>;
};

const SOURCE = "https://raw.githubusercontent.com/YourMJK/dreimetadaten/master/metadata/json/Serie.json";
const STREAMING = ["spotify", "appleMusic", "amazonMusic", "youTubeMusic", "deezer", "bookbeat"] as const;

const file = process.argv[2];
const json = file ? JSON.parse(await Bun.file(file).text()) : await (await fetch(SOURCE)).json();
const serie: Folge[] = json.serie;

const q = (v: string | null | undefined) => (v == null || v === "" ? "NULL" : `'${v.replace(/'/g, "''")}'`);
const j = (v: unknown) => (v == null ? "NULL" : `${q(JSON.stringify(v))}::jsonb`);

// iTunes-Cover als Pfad (wie bisher), sonst volle URL von dreifragezeichen.de
function cover(links: Record<string, string> = {}) {
  const it = links.cover_itunes;
  if (it) {
    const m = it.match(/mzstatic\.com\/(?:us\/)?r\d+\/(.+)$/);
    if (m) return m[1].replace(/\/source$/, "");
  }
  return links.cover_dreifragezeichen ?? null;
}

const rows = serie.map((f) => {
  const links = f.links ?? {};
  const streaming = Object.fromEntries(STREAMING.filter((k) => links[k]).map((k) => [k, links[k]]));
  const speakers = (f.sprechrollen ?? []).map((s) => ({ role: s.rolle, speaker: s.sprecher }));
  const ms = Number(f.gesamtdauer);
  return `(${[
    Number(f.nummer),
    q(f.titel),
    q(f.veröffentlichungsdatum),
    q(f.beschreibung ?? f.gesamtbeschreibung ?? f.kurzbeschreibung),
    q(f.autor),
    ms ? Math.round(ms / 60000) : "NULL",
    q(cover(links)),
    q(f.hörspielskriptautor),
    speakers.length ? j(speakers) : "NULL",
    Object.keys(streaming).length ? j(streaming) : "NULL",
  ].join(",")})`;
});

console.log(`-- Alle Folgen der Hauptserie aus dreimetadaten.de (CC BY 4.0), Stand ${json.dbInfo?.lastModified ?? "unbekannt"}
-- Erzeugt mit scripts/dreimetadaten-sql.ts. Kann gefahrlos mehrfach ausgeführt werden.

ALTER TABLE public.episodes ADD COLUMN IF NOT EXISTS script_author text;
ALTER TABLE public.episodes ADD COLUMN IF NOT EXISTS speakers jsonb;
ALTER TABLE public.episodes ADD COLUMN IF NOT EXISTS links jsonb;

INSERT INTO public.episodes (number,title,release_date,description,author,duration_minutes,cover_path,script_author,speakers,links) VALUES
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
  links = EXCLUDED.links;`);

// Erzeugt SQL, das alle Folgen der Hauptserie aus dreimetadaten.de in die Tabelle "episodes" schreibt.
// Daten: dreimetadaten.de (CC BY 4.0), https://github.com/YourMJK/dreimetadaten
//
// Aufruf:  bun scripts/dreimetadaten-sql.ts [Serie.json] > drizzle/migrations/0003_dreimetadaten_episoden.sql
// Ohne Datei wird die aktuelle Serie.json aus dem dreimetadaten-Repository geladen.

type Sprechrolle = { rolle: string; sprecher: string; pseudonym?: string };
type Kapitel = { titel: string; start: number; end: number };
type Teil = { teilNummer: number; titel: string; kapitel?: Kapitel[] };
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
  kapitel?: Kapitel[];
  teile?: Teil[];
  links?: Record<string, string>;
};

const SOURCE = "https://raw.githubusercontent.com/YourMJK/dreimetadaten/master/metadata/json/Serie.json";
const LINKS = ["dreifragezeichen", "spotify", "appleMusic", "amazonMusic"] as const;

const file = process.argv[2];
const json = file ? JSON.parse(await Bun.file(file).text()) : await (await fetch(SOURCE)).json();
const serie: Folge[] = json.serie;

const q = (v: string | null | undefined) => (v == null || v === "" ? "NULL" : `'${v.replace(/'/g, "''")}'`);
const j = (v: unknown) => (v == null ? "NULL" : `${q(JSON.stringify(v))}::jsonb`);

const https = (u?: string) => (u ? u.replace(/^http:\/\//, "https://") : undefined);

// Kapitel; bei Mehrteilern (z. B. Folge 100) mit dem Teil, zu dem sie gehören
function chapters(f: Folge) {
  const map = (k: Kapitel[], part?: string) => k.map((c) => ({ title: c.titel, start: c.start, end: c.end, ...(part ? { part } : {}) }));
  if (f.kapitel?.length) return map(f.kapitel);
  const all = (f.teile ?? []).flatMap((t) => map(t.kapitel ?? [], `Teil ${t.teilNummer}: ${t.titel}`));
  return all.length ? all : null;
}

const rows = serie.map((f) => {
  const links = f.links ?? {};
  const picked = Object.fromEntries(LINKS.filter((k) => links[k]).map((k) => [k, https(links[k])]));
  const speakers = (f.sprechrollen ?? []).map((s) => ({ role: s.rolle, speaker: s.sprecher }));
  const ms = Number(f.gesamtdauer);
  return `(${[
    Number(f.nummer),
    q(f.titel),
    q(f.veröffentlichungsdatum),
    q(f.gesamtbeschreibung ?? f.beschreibung),
    q(f.autor),
    ms ? Math.round(ms / 60000) : "NULL",
    q(https(links.cover)),
    q(f.hörspielskriptautor),
    speakers.length ? j(speakers) : "NULL",
    Object.keys(picked).length ? j(picked) : "NULL",
    j(chapters(f)),
  ].join(",")})`;
});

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

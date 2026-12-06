// Gemeinsame Umwandlung: dreimetadaten.de (Serie.json) -> Zeilen für die Tabelle "episodes".
// Daten: dreimetadaten.de (CC BY 4.0), https://github.com/YourMJK/dreimetadaten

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
  veröffentlichungsdatum?: string;
  gesamtdauer?: number | string;
  sprechrollen?: Sprechrolle[];
  kapitel?: Kapitel[];
  teile?: Teil[];
  links?: Record<string, string>;
};

export type EpisodeRow = {
  number: number;
  title: string;
  release_date: string | null;
  description: string | null;
  author: string | null;
  duration_minutes: number | null;
  cover_path: string | null;
  script_author: string | null;
  speakers: { role: string; speaker: string }[] | null;
  links: Record<string, string> | null;
  chapters: { title: string; start: number; end: number; part?: string }[] | null;
};

export const SOURCE = "https://raw.githubusercontent.com/YourMJK/dreimetadaten/master/metadata/json/Serie.json";
const LINKS = ["dreifragezeichen", "spotify", "appleMusic", "amazonMusic"] as const;

/** Lädt Serie.json aus einer Datei oder (ohne Datei) aus dem dreimetadaten-Repository. */
export async function loadSerie(file?: string) {
  if (file) return JSON.parse(await Bun.file(file).text());
  const res = await fetch(SOURCE);
  if (!res.ok) throw new Error(`dreimetadaten nicht erreichbar: HTTP ${res.status}`);
  return res.json();
}

// Nur echte Web-Adressen übernehmen (http wird zu https), alles andere wird verworfen
const https = (u?: string) => {
  const s = u?.trim().replace(/^http:\/\//i, "https://");
  return s && /^https:\/\//i.test(s) ? s : undefined;
};
const text = (v?: string) => (v ? v : null);

// Kapitel; bei Mehrteilern (z. B. Folge 100) mit dem Teil, zu dem sie gehören
function chapters(f: Folge) {
  const map = (k: Kapitel[], part?: string) => k.map((c) => ({ title: c.titel, start: c.start, end: c.end, ...(part ? { part } : {}) }));
  if (f.kapitel?.length) return map(f.kapitel);
  const all = (f.teile ?? []).flatMap((t) => map(t.kapitel ?? [], `Teil ${t.teilNummer}: ${t.titel}`));
  return all.length ? all : null;
}

export function toEpisodes(json: { serie: Folge[] }): EpisodeRow[] {
  return json.serie.map((f) => {
    const links = f.links ?? {};
    const picked = Object.fromEntries(LINKS.filter((k) => https(links[k])).map((k) => [k, https(links[k])!]));
    const speakers = (f.sprechrollen ?? []).map((s) => ({ role: s.rolle, speaker: s.sprecher }));
    const ms = Number(f.gesamtdauer);
    return {
      number: Number(f.nummer),
      title: f.titel,
      release_date: text(f.veröffentlichungsdatum),
      description: text(f.gesamtbeschreibung ?? f.beschreibung),
      author: text(f.autor),
      duration_minutes: ms ? Math.round(ms / 60000) : null,
      cover_path: text(https(links.cover)),
      script_author: text(f.hörspielskriptautor),
      speakers: speakers.length ? speakers : null,
      links: Object.keys(picked).length ? picked : null,
      chapters: chapters(f),
    };
  });
}

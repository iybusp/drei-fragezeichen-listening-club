import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { episodesQuery, splitNames, type Episode } from "@/lib/data";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Avatar } from "./Avatar";

// Suchleiste in der Kopfleiste mit Vorschlagsliste (Folgen, Personen, User).

type Suggestion = {
  key: string;
  label: string;
  type: "Folge" | "Sprecher" | "Autor" | "Skriptautor" | "User";
  avatar?: { avatar: string | null; name: string };
  go: () => void;
};

const MAX_EPISODES = 5;
const MAX_PER_PERSON_TYPE = 5;
const MAX_USERS = 5;

// Sammelt alle Namen einer Sorte (z. B. alle Sprecher), die zum Suchtext passen.
function matchingNames(
  episodes: Episode[],
  pick: (e: Episode) => (string | null | undefined)[],
  needle: string,
) {
  // Zählt, in wie vielen Folgen jemand vorkommt
  const counts = new Map<string, number>();
  for (const e of episodes) {
    const inEpisode = new Set(pick(e).flatMap((v) => splitNames(v)));
    for (const n of inEpisode) counts.set(n, (counts.get(n) ?? 0) + 1);
  }
  return (
    [...counts.keys()]
      .filter((n) => n.toLowerCase().includes(needle))
      // Wer in den meisten Folgen vorkommt, steht oben
      .sort((a, b) => counts.get(b)! - counts.get(a)! || a.localeCompare(b, "de"))
      .slice(0, MAX_PER_PERSON_TYPE)
  );
}

function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export function SiteSearch() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);

  const needle = q.trim().toLowerCase();
  const enabled = needle.length >= 2;
  const { data: episodes = [] } = useQuery({ ...episodesQuery(), enabled: open || enabled });

  // Usernamen kommen direkt aus der Datenbank (Zeichen, die die Suche stören würden, entfernen wir)
  const userNeedle = useDebounced(needle.replace(/[,()%_\\*]/g, ""), 200);
  const { data: users = [] } = useQuery({
    queryKey: ["user-search", userNeedle],
    enabled: userNeedle.length >= 2,
    staleTime: 1000 * 60,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("username, display_name, avatar")
        .or(`username.ilike.%${userNeedle}%,display_name.ilike.%${userNeedle}%`)
        .limit(MAX_USERS);
      if (error) throw error;
      return data;
    },
  });

  const suggestions = useMemo<Suggestion[]>(() => {
    if (!enabled) return [];
    const toPerson = (type: Suggestion["type"]) => (name: string) => ({
      key: `${type}-${name}`,
      label: name,
      type,
      go: () => navigate({ to: "/person/$name", params: { name } }),
    });
    const eps = episodes
      .filter((e) => `${e.number} ${e.title}`.toLowerCase().includes(needle))
      .slice(0, MAX_EPISODES)
      .map((e) => ({
        key: `folge-${e.number}`,
        label: `${e.number} · ${e.title}`,
        type: "Folge" as const,
        go: () => navigate({ to: "/folge/$nummer", params: { nummer: String(e.number) } }),
      }));
    return [
      ...eps,
      ...matchingNames(episodes, (e) => (e.speakers ?? []).map((s) => s.speaker), needle).map(
        toPerson("Sprecher"),
      ),
      ...matchingNames(episodes, (e) => [e.author], needle).map(toPerson("Autor")),
      ...matchingNames(episodes, (e) => [e.script_author], needle).map(toPerson("Skriptautor")),
      ...(userNeedle.length >= 2 && needle.includes(userNeedle) ? users : []).map((u) => ({
        key: `user-${u.username}`,
        label:
          u.display_name && u.display_name !== u.username
            ? `${u.display_name} (@${u.username})`
            : `@${u.username}`,
        type: "User" as const,
        avatar: { avatar: u.avatar, name: u.display_name ?? u.username },
        go: () => navigate({ to: "/u/$username", params: { username: u.username } }),
      })),
    ];
  }, [enabled, episodes, needle, users, userNeedle, navigate]);

  useEffect(() => setActive(0), [needle]);

  // Liste schließen, wenn man daneben klickt
  useEffect(() => {
    const onDown = (ev: MouseEvent) => {
      if (!boxRef.current?.contains(ev.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const choose = (s: Suggestion) => {
    s.go();
    setQ("");
    setOpen(false);
  };

  const showList = open && enabled;

  return (
    <div ref={boxRef} className="relative w-full sm:w-56 md:w-72">
      <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="search"
        value={q}
        placeholder="Suchen…"
        aria-label="Suchen"
        className="h-8 pl-8"
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
          if (!showList || !suggestions.length) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => (a + 1) % suggestions.length);
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => (a - 1 + suggestions.length) % suggestions.length);
          } else if (e.key === "Enter") {
            e.preventDefault();
            const s = suggestions[active];
            if (s) choose(s);
          }
        }}
      />
      {showList && (
        <ul className="absolute right-0 top-full z-50 mt-1 max-h-[70vh] w-[min(22rem,90vw)] overflow-y-auto rounded-md border border-border bg-popover py-1 shadow-lg">
          {suggestions.length === 0 ? (
            <li className="px-3 py-2 text-sm text-muted-foreground">Keine Treffer</li>
          ) : (
            suggestions.map((s, i) => (
              <li key={s.key}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => choose(s)}
                  className={cn(
                    "flex w-full items-center justify-between gap-3 px-3 py-1.5 text-left text-sm",
                    i === active ? "bg-secondary text-q-white" : "text-foreground",
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    {s.avatar && <Avatar avatar={s.avatar.avatar} name={s.avatar.name} size={20} />}
                    <span className="truncate">{s.label}</span>
                  </span>
                  <span className="shrink-0 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                    {s.type}
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}

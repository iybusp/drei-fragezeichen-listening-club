import { coverUrl } from "./data";

// Die Profilbilder, aus denen man wählen kann.
// Der "id"-Wert wird in der Datenbank gespeichert (Spalte profiles.avatar).
// Wichtig: Wer hier etwas ergänzt, muss es auch in der Datenbank-Regel "profiles_avatar_valid" erlauben.

export type AvatarOption = { id: string; label: string; src: (size: number) => string };

const figur = (id: string, label: string): AvatarOption => ({ id, label, src: () => `/avatars/${id}.webp` });

export const FIGUREN: AvatarOption[] = [
  figur("drei", "Die drei ???"),
  figur("rot", "Rotes Fragezeichen"),
  figur("blau", "Blaues Fragezeichen"),
  figur("weiss", "Weißes Fragezeichen"),
  figur("hitchcock", "Alfred Hitchcock"),
  figur("justus", "Justus (Kids)"),
  figur("bob", "Bob (Kids)"),
  figur("peter", "Peter (Kids)"),
];

export const COVER_FOLGEN = 22;

export const COVER: AvatarOption[] = Array.from({ length: COVER_FOLGEN }, (_, i) => {
  const n = i + 1;
  return {
    id: `folge-${n}`,
    label: `Folge ${n}`,
    src: (size: number) => coverUrl(`https://dreimetadaten.de/data/Serie/${String(n).padStart(3, "0")}/cover.png`, size),
  };
});

const ALLE = new Map([...FIGUREN, ...COVER].map((a) => [a.id, a]));

export function findAvatar(id: string | null | undefined) {
  return id ? ALLE.get(id) : undefined;
}

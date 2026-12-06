-- Fragezeichen-Archiv: Profilbilder (Stand 6.12.2026)
--
-- So führst du das aus:
--   1. supabase.com öffnen, Projekt "ucunobvabbsermcmogaq" wählen
--   2. Links "SQL Editor" > "New query"
--   3. Diesen ganzen Text hineinkopieren und auf "Run" klicken
--   4. Unten erscheint eine Zeile mit "avatar", dann hat alles geklappt
--
-- Das Skript kann gefahrlos mehrfach ausgeführt werden.
-- Bestehende Daten werden NICHT verändert oder gelöscht.

-- 1) Neues Feld "avatar" im Profil (leer = noch kein Bild gewählt)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar text;

-- 2) Nur Bilder aus unserer Liste sind erlaubt
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_avatar_valid;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_avatar_valid CHECK (
  avatar IS NULL
  OR avatar IN ('drei', 'rot', 'blau', 'weiss', 'hitchcock', 'justus', 'bob', 'peter')
  OR avatar ~ '^folge-([1-9]|1[0-9]|2[0-2])$'
);

-- 3) User dürfen jetzt Anzeigename, "Über mich" UND ihr Profilbild ändern (sonst nichts)
REVOKE UPDATE ON public.profiles FROM authenticated, anon;
GRANT UPDATE (display_name, bio, avatar) ON public.profiles TO authenticated;

-- 4) Kontrolle
SELECT column_name FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'avatar';

import { Link, useNavigate } from "@tanstack/react-router";
import { Logo } from "./Logo";
import { SiteSearch } from "./SiteSearch";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChevronDown } from "lucide-react";

export function SiteHeader() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const navCls = "text-xs font-semibold uppercase tracking-widest text-muted-foreground hover:text-q-white";
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-header/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-2 gap-y-2 px-4 py-3 sm:h-16 sm:flex-nowrap sm:gap-6 sm:py-0">
        <Link to="/">
          {/* Auf sehr schmalen Handys (unter 360 px) nur die ???, damit alles in eine Zeile passt */}
          <Logo textClassName="max-[359px]:hidden" />
        </Link>
        <nav className="flex items-center border-l border-border pl-3 sm:pl-6">
          <Link to="/folgen" className={`${navCls} whitespace-nowrap`} activeProps={{ className: "text-q-white" }}>
            Alle Folgen
          </Link>
        </nav>
        {/* Auf dem Handy rutscht die Suche in eine eigene Zeile unter Logo und Anmelden */}
        <div className="order-last w-full sm:order-none sm:ml-auto sm:w-auto">
          <SiteSearch />
        </div>
        <div className="ml-auto flex items-center sm:ml-0">
          {user && profile ? (
            <DropdownMenu>
              <DropdownMenuTrigger className={`${navCls} flex items-center gap-1`}>
                <span className="flex size-6 items-center justify-center rounded-full bg-secondary text-[10px] text-q-white">
                  {(profile.display_name ?? profile.username).slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden max-w-40 truncate sm:inline">{profile.display_name ?? profile.username}</span>
                <ChevronDown className="size-3" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => navigate({ to: "/u/$username", params: { username: profile.username } })}>
                  Profil
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate({ to: "/einstellungen" })}>Einstellungen</DropdownMenuItem>
                <DropdownMenuItem
                  onClick={async () => {
                    await supabase.auth.signOut();
                    navigate({ to: "/" });
                  }}
                >
                  Abmelden
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button asChild size="sm">
              <Link to="/auth">Anmelden</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}

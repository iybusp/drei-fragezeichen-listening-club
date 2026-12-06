import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { COVER, FIGUREN, type AvatarOption } from "@/lib/avatars";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Fenster zum Auswählen des Profilbilds. Ein Klick speichert sofort.
export function AvatarPicker({
  userId,
  current,
  open,
  onOpenChange,
}: {
  userId: string;
  current: string | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const qc = useQueryClient();
  const [saving, setSaving] = useState(false);

  async function choose(id: string | null) {
    setSaving(true);
    const { error } = await supabase.from("profiles").update({ avatar: id }).eq("id", userId);
    setSaving(false);
    if (error) {
      toast.error("Das Profilbild konnte nicht gespeichert werden");
      return;
    }
    toast.success("Profilbild gespeichert");
    qc.invalidateQueries();
    onOpenChange(false);
  }

  const grid = (list: AvatarOption[]) => (
    <div className="grid grid-cols-4 gap-3 sm:grid-cols-6">
      {list.map((a) => (
        <button
          key={a.id}
          type="button"
          disabled={saving}
          title={a.label}
          aria-label={a.label}
          aria-pressed={current === a.id}
          onClick={() => choose(a.id)}
          className={cn(
            "aspect-square overflow-hidden rounded-full ring-2 ring-transparent ring-offset-2 ring-offset-background transition hover:ring-q-blue focus-visible:outline-none focus-visible:ring-q-blue",
            current === a.id && "ring-q-white",
          )}
        >
          <img src={a.src(160)} alt="" loading="lazy" className="size-full bg-secondary object-cover" />
        </button>
      ))}
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Profilbild wählen</DialogTitle>
        </DialogHeader>
        <h3 className="section-title">Figuren</h3>
        {grid(FIGUREN)}
        <h3 className="section-title mt-4">Cover Folge 1–22</h3>
        {grid(COVER)}
        {current && (
          <Button variant="secondary" size="sm" className="mt-4 self-start" disabled={saving} onClick={() => choose(null)}>
            Profilbild entfernen
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}

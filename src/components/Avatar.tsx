import { findAvatar } from "@/lib/avatars";
import { cn } from "@/lib/utils";

// Rundes Profilbild. Wer noch keins gewählt hat, bekommt den ersten Buchstaben des Namens.
export function Avatar({
  avatar,
  name,
  size = 24,
  className,
}: {
  avatar: string | null | undefined;
  name: string;
  size?: number;
  className?: string;
}) {
  const a = findAvatar(avatar);
  const style = { width: size, height: size, fontSize: Math.max(10, Math.round(size * 0.4)) };
  return a ? (
    <img
      src={a.src(size * 2)}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      style={style}
      className={cn("shrink-0 rounded-full bg-secondary object-cover", className)}
    />
  ) : (
    <span
      aria-hidden
      style={style}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-secondary font-display font-bold text-q-white",
        className,
      )}
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}

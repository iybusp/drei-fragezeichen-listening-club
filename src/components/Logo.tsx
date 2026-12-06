export function Logo({ textClassName }: { textClassName?: string }) {
  return (
    <span className="flex items-center gap-2 font-display text-xl font-extrabold tracking-tight text-q-white">
      <span className="flex gap-0.5 text-2xl leading-none">
        <span className="text-q-white">?</span>
        <span className="text-q-red">?</span>
        <span className="text-q-blue">?</span>
      </span>
      <span className={textClassName}>Hörboxd</span>
    </span>
  );
}

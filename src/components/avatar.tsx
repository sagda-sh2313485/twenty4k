const GRADIENTS = [
  "bg-plum-gradient",
  "bg-berry-gradient",
  "bg-emerald-tile-gradient",
  "bg-ocean-gradient",
  "bg-gold-btn",
] as const;

// Same username always gets the same color
function pick(name: string) {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return GRADIENTS[hash % GRADIENTS.length];
}

export function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  return (
    <span
      aria-hidden
      style={{ width: size, height: size, fontSize: size * 0.42 }}
      className={`avatar-circle inline-flex shrink-0 items-center justify-center font-display font-bold text-white ${pick(name)}`}
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

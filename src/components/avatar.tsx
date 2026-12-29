const GRADIENTS = [
  "bg-plum-gradient",
  "bg-berry-gradient",
  "bg-emerald-tile-gradient",
  "bg-ocean-gradient",
  "bg-gold-btn",
] as const;

// Soft pastel versions of the same colors, for chat-style bubbles
const BUBBLES = [
  "linear-gradient(160deg, #f3edfd, #d9d2f7)",
  "linear-gradient(160deg, #fbeaf0, #f4c0d1)",
  "linear-gradient(160deg, #e1f5ee, #b9e6d5)",
  "linear-gradient(160deg, #e6f1fb, #b5d4f4)",
  "linear-gradient(160deg, #faeeda, #f5d99a)",
] as const;

// Same username always gets the same color
function colorIndex(name: string) {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return hash % GRADIENTS.length;
}

export function bubbleBackground(name: string): string {
  return BUBBLES[colorIndex(name)];
}

export function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  return (
    <span
      aria-hidden
      style={{ width: size, height: size, fontSize: size * 0.42 }}
      className={`avatar-circle inline-flex shrink-0 items-center justify-center font-display font-bold text-white ${GRADIENTS[colorIndex(name)]}`}
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

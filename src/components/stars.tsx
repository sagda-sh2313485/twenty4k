import { Star } from "lucide-react";

// Read-only stars, e.g. on someone else's note
export function Stars({ rating, size = 13 }: { rating: number; size?: number }) {
  return (
    <span className="inline-flex gap-0.5 text-gold" aria-label={`${rating} out of 5 stars`} role="img">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} fill={n <= rating ? "currentColor" : "none"} className={n <= rating ? "" : "text-plum/20"} aria-hidden />
      ))}
    </span>
  );
}

"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Star } from "lucide-react";
import { setRating } from "./actions";

export function StarRating({ tmdbId, initial }: { tmdbId: number; initial: number | null }) {
  const [rating, setOptimistic] = useOptimistic(initial);
  const [hover, setHover] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  function choose(n: number) {
    const next = n === rating ? null : n; // clicking your current rating clears it
    setError(null);
    startTransition(async () => {
      setOptimistic(next);
      const res = await setRating(tmdbId, next);
      if (res.error) setError(res.error);
    });
  }

  const shown = hover ?? rating ?? 0;

  return (
    <div>
      <div
        role="radiogroup"
        aria-label="Your rating"
        title={rating ? "click your rating again to clear it" : "rating it also marks it watched"}
        className="flex gap-0.5"
        onMouseLeave={() => setHover(null)}
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            aria-label={`${n} star${n > 1 ? "s" : ""}${rating === n ? " (click again to clear)" : ""}`}
            onMouseEnter={() => setHover(n)}
            onFocus={() => setHover(n)}
            onBlur={() => setHover(null)}
            onClick={() => choose(n)}
            className="rounded-md p-0.5 text-gold transition hover:scale-110"
          >
            <Star size={24} fill={n <= shown ? "currentColor" : "none"} className={n <= shown ? "" : "text-plum/20"} aria-hidden />
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="mt-1 text-xs text-berry">
          {error}
        </p>
      )}
    </div>
  );
}

"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Check, LoaderCircle, Plus } from "lucide-react";
import { addToWatchlist, setWatched } from "../../watchlist/actions";

// "add to watchlist", or your watched tick if it's already there
export function WatchlistControl({
  tmdbId,
  item,
}: {
  tmdbId: number;
  item: { id: string; watched: boolean } | null;
}) {
  const [watched, setOptimisticWatched] = useOptimistic(item?.watched ?? false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!item) {
    return (
      <div className="flex flex-col items-start gap-1">
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              setError(null);
              const res = await addToWatchlist(tmdbId);
              if (res.error) setError(res.error);
            })
          }
          className="btn-pill-accent"
        >
          {pending ? <LoaderCircle size={14} className="animate-spin" aria-hidden /> : <Plus size={14} aria-hidden />}
          add to watchlist
        </button>
        {error && <p role="alert" className="text-xs text-berry">{error}</p>}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        aria-pressed={watched}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            setOptimisticWatched(!watched);
            const res = await setWatched(item.id, !watched);
            if (res.error) setError(res.error);
          })
        }
        className={`btn-pill ${watched ? "bg-emerald-btn text-emerald-soft shadow-glossy-btn" : "border border-plum/15 bg-white text-plum"}`}
      >
        <Check size={14} strokeWidth={3} aria-hidden />
        {watched ? "watched" : "mark as watched"}
      </button>
      <p className="text-[11px] text-plum/50">on your watchlist</p>
      {error && <p role="alert" className="text-xs text-berry">{error}</p>}
    </div>
  );
}

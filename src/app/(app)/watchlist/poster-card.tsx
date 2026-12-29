"use client";

import { useOptimistic, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, X } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { fallbackGradient, posterUrl } from "@/lib/posters";
import { removeFromWatchlist, setWatched } from "./actions";
import { PlaylistMenu } from "./playlist-menu";

export type PosterItem = {
  id: string; // watchlist item id
  watched: boolean;
  movieId: number;
  title: string;
  releaseYear: number | null;
  posterPath: string | null;
  playlistIds: string[];
};

export function PosterCard({
  item,
  playlists,
}: {
  item: PosterItem;
  playlists: { id: string; name: string }[];
}) {
  const [watched, setOptimisticWatched] = useOptimistic(item.watched);
  const [removing, setRemoving] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  function toggleWatched() {
    const next = !watched;
    setError(null);
    startTransition(async () => {
      setOptimisticWatched(next); // update the badge right away
      const res = await setWatched(item.id, next);
      if (res.error) setError(res.error); // the badge flips back on its own
    });
  }

  function remove() {
    setRemoving(true);
    setError(null);
    startTransition(async () => {
      const res = await removeFromWatchlist(item.id);
      if (res.error) {
        setError(res.error);
        setRemoving(false);
      } else {
        setConfirmRemove(false);
      }
    });
  }

  const src = posterUrl(item.posterPath, "w342");

  return (
    <div className={`group transition-opacity ${removing ? "opacity-40" : ""}`}>
      {/* Outer box holds the badges and the playlist menu, so the menu isn't clipped */}
      <div className="relative aspect-[2/3]">
        {/* Inner box clips only the image to the rounded corners. Clicking it opens the movie. */}
        <Link
          href={`/movies/${item.movieId}`}
          aria-label={`Open ${item.title}`}
          className={`absolute inset-0 overflow-hidden rounded-xl shadow-glossy transition hover:brightness-105 ${
            src ? "bg-lilac" : fallbackGradient(item.movieId)
          }`}
        >
          {src ? (
            <Image
              src={src}
              alt={`Poster for ${item.title}`}
              fill
              unoptimized
              sizes="(min-width: 1024px) 16vw, (min-width: 640px) 25vw, 33vw"
              className="object-cover"
            />
          ) : (
            <span className="absolute inset-0 flex items-end p-2 pr-8 font-display text-xs leading-tight font-bold text-white">
              {item.title}
            </span>
          )}
        </Link>

        {/* Watched: top-left */}
        <button
          type="button"
          onClick={toggleWatched}
          aria-pressed={watched}
          aria-label={watched ? `Mark ${item.title} as not watched` : `Mark ${item.title} as watched`}
          className={`badge-circle absolute top-1.5 left-1.5 transition ${
            watched ? "bg-emerald text-emerald-soft" : "bg-white/80 text-plum/50 hover:text-emerald"
          }`}
        >
          <Check size={13} strokeWidth={3} aria-hidden />
        </button>

        {/* Remove: top-right, shows on hover (always on touch screens) */}
        <button
          type="button"
          onClick={() => setConfirmRemove(true)}
          disabled={removing}
          aria-label={`Remove ${item.title} from your watchlist`}
          className="badge-circle absolute top-1.5 right-1.5 bg-white/80 text-plum/60 opacity-0 transition group-hover:opacity-100 hover:text-berry focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
        >
          <X size={13} strokeWidth={3} aria-hidden />
        </button>

        {/* Playlists: bottom-right */}
        <div className="absolute right-1.5 bottom-1.5">
          <PlaylistMenu
            itemId={item.id}
            movieTitle={item.title}
            playlists={playlists}
            initialSelected={item.playlistIds}
          />
        </div>
      </div>

      <Link href={`/movies/${item.movieId}`} className="mt-1.5 block truncate text-xs font-medium hover:underline" title={item.title}>
        {item.title}
      </Link>
      <p className="text-[11px] text-plum/50">{item.releaseYear ?? ""}</p>
      {error && !confirmRemove && (
        <p className="text-[11px] text-berry" role="alert">
          {error}
        </p>
      )}

      <ConfirmDialog
        open={confirmRemove}
        title="remove from watchlist?"
        message={`"${item.title}" will also leave any playlists it's in.`}
        confirmLabel="remove"
        danger
        pending={removing}
        error={error}
        onConfirm={remove}
        onCancel={() => {
          setConfirmRemove(false);
          setError(null);
        }}
      />
    </div>
  );
}

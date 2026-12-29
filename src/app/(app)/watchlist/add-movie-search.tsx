"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, LoaderCircle, Plus, Search } from "lucide-react";
import { fallbackGradient, posterUrl } from "@/lib/posters";
import type { TmdbMovie } from "@/lib/tmdb";
import { addToWatchlist, searchTmdb } from "./actions";

export function AddMovieSearch({ savedIds }: { savedIds: number[] }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<TmdbMovie[]>([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [justAdded, setJustAdded] = useState<number[]>([]);
  const [addingId, setAddingId] = useState<number | null>(null);
  const [, startTransition] = useTransition();
  const boxRef = useRef<HTMLDivElement>(null);
  const latestQuery = useRef("");

  const saved = new Set([...savedIds, ...justAdded]);

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Search 350ms after you stop typing
  function onQueryChange(value: string) {
    setQuery(value);
    const q = value.trim();
    latestQuery.current = q;
    if (timer.current) clearTimeout(timer.current);

    if (q.length < 2) {
      setResults([]);
      setError(null);
      setSearching(false);
      return;
    }

    setSearching(true);
    timer.current = setTimeout(async () => {
      const res = await searchTmdb(q);
      if (latestQuery.current !== q) return; // a newer search started; ignore this one
      setResults(res.results);
      setError(res.error ?? null);
      setSearching(false);
      setOpen(true);
    }, 350);
  }

  // Cancel a waiting search if you leave the page
  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  // Close the results when you click elsewhere or press Escape
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  function add(id: number) {
    setAddingId(id);
    setError(null);
    startTransition(async () => {
      const res = await addToWatchlist(id);
      if (res.error) setError(res.error);
      else setJustAdded((ids) => [...ids, id]);
      setAddingId(null);
    });
  }

  const showPanel = open && query.trim().length >= 2;

  return (
    <div ref={boxRef} className="relative max-w-md">
      <label className="flex items-center gap-2 rounded-full border border-plum/10 bg-white px-4 py-2.5 focus-within:border-plum-light">
        <Search size={16} className="shrink-0 text-plum/50" aria-hidden />
        <span className="sr-only">Search for a movie to add</span>
        <input
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          onFocus={() => setOpen(true)}
          placeholder="search or add a movie…"
          className="w-full bg-transparent text-sm outline-none placeholder:text-plum/40"
          autoComplete="off"
        />
        {searching && <LoaderCircle size={16} className="shrink-0 animate-spin text-plum/50" aria-label="Searching" />}
      </label>

      {showPanel && (
        <div className="card absolute top-full right-0 left-0 z-20 mt-2 overflow-hidden shadow-lg shadow-plum/10">
          {error && <p className="px-4 py-3 text-xs text-berry" role="alert">{error}</p>}

          {!error && !searching && results.length === 0 && (
            <p className="px-4 py-3 text-xs text-plum/60">no movies found for &ldquo;{query.trim()}&rdquo;</p>
          )}

          {results.length > 0 && (
            <ul className="max-h-96 overflow-y-auto">
              {results.map((movie) => {
                const isSaved = saved.has(movie.id);
                const src = posterUrl(movie.posterPath, "w92");
                return (
                  <li key={movie.id} className="flex items-center gap-3 border-b border-plum/5 px-3 py-2 last:border-0">
                    <Link
                      href={`/movies/${movie.id}`}
                      onClick={() => setOpen(false)}
                      className="flex min-w-0 flex-1 items-center gap-3 rounded-lg hover:opacity-80"
                    >
                      {src ? (
                        <Image
                          src={src}
                          alt=""
                          width={36}
                          height={54}
                          unoptimized
                          className="h-[54px] w-9 shrink-0 rounded-md object-cover"
                        />
                      ) : (
                        <div className={`h-[54px] w-9 shrink-0 rounded-md ${fallbackGradient(movie.id)}`} />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-sm font-bold">{movie.title}</p>
                        <p className="text-xs text-plum/50">{movie.releaseYear ?? "year unknown"}</p>
                      </div>
                    </Link>
                    {isSaved ? (
                      <span className="flex items-center gap-1 text-xs text-emerald">
                        <Check size={14} aria-hidden /> on your list
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => add(movie.id)}
                        disabled={addingId !== null}
                        className="btn-pill-accent px-3 py-1 text-xs"
                        aria-label={`Add ${movie.title} to your watchlist`}
                      >
                        {addingId === movie.id ? (
                          <LoaderCircle size={14} className="animate-spin" aria-hidden />
                        ) : (
                          <Plus size={14} aria-hidden />
                        )}
                        add
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          <p className="bg-lilac-soft px-4 py-1.5 text-[10px] text-plum/50">movie data and posters from TMDB</p>
        </div>
      )}
    </div>
  );
}

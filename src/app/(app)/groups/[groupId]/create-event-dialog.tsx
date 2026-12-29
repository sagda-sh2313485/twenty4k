"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Image from "next/image";
import { Check, LoaderCircle, Search } from "lucide-react";
import { dayKey, localTimeZone } from "@/lib/dates";
import { fallbackGradient, posterUrl } from "@/lib/posters";
import type { TmdbMovie } from "@/lib/tmdb";
import { searchTmdb } from "../../watchlist/actions";
import { createEvent } from "../event-actions";

type Movie = TmdbMovie;

export function CreateEventDialog({
  open,
  onClose,
  groupId,
  watchlist,
}: {
  open: boolean;
  onClose: () => void;
  groupId: string;
  watchlist: Movie[];
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [movie, setMovie] = useState<Movie | null>(null);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("20:00");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Search state
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Movie[]>([]);
  const [searching, setSearching] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef("");

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  function reset() {
    setMovie(null);
    setDate("");
    setTime("20:00");
    setNote("");
    setError(null);
    setQuery("");
    setResults([]);
  }

  function close() {
    if (pending) return;
    reset();
    onClose();
  }

  function onQueryChange(value: string) {
    setQuery(value);
    const q = value.trim();
    latest.current = q;
    if (timer.current) clearTimeout(timer.current);
    if (q.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    timer.current = setTimeout(async () => {
      const res = await searchTmdb(q);
      if (latest.current !== q) return;
      setResults(res.results);
      setError(res.error ?? null);
      setSearching(false);
    }, 350);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!movie) return setError("Pick a movie first.");
    if (!date || !time) return setError("Pick a date and time.");

    // "2026-01-02T20:00" is read as YOUR local time, then sent as universal time
    const local = new Date(`${date}T${time}`);
    if (Number.isNaN(local.getTime())) return setError("That date or time doesn't look right.");
    if (local.getTime() < Date.now()) return setError("Pick a time that hasn't passed yet.");

    setError(null);
    startTransition(async () => {
      const res = await createEvent({ groupId, tmdbId: movie.id, startsAt: local.toISOString(), note });
      if (res.error) setError(res.error);
      else {
        reset();
        onClose();
      }
    });
  }

  // Your watchlist matches first, then TMDb results that aren't already shown
  const q = normalize(query.trim());
  const typed = q.length >= 2;
  const watchlistMatches = typed ? watchlist.filter((m) => normalize(m.title).includes(q)) : [];
  const shownIds = new Set(watchlistMatches.map((m) => m.id));
  const tmdbOnly = typed ? results.filter((m) => !shownIds.has(m.id)) : [];

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      aria-label="Plan a movie night"
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md rounded-2xl border border-plum/10 bg-white p-0 text-plum shadow-xl shadow-plum/20 backdrop:bg-plum/30 backdrop:backdrop-blur-[2px]"
    >
      <form onSubmit={submit} className="flex flex-col gap-4 p-6">
        <h2 className="font-display text-lg font-bold">plan a movie night</h2>

        {/* 1. Movie */}
        <fieldset>
          <legend className="mb-2 text-xs text-plum/60">movie</legend>
          {movie ? (
            <div className="flex items-center gap-3 rounded-xl bg-lilac-soft p-2.5">
              <Thumb movie={movie} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-sm font-bold">{movie.title}</p>
                <p className="text-xs text-plum/50">{movie.releaseYear ?? ""}</p>
              </div>
              <button type="button" onClick={() => setMovie(null)} className="text-xs text-berry">
                change
              </button>
            </div>
          ) : (
            <>
              <label className="mb-2 flex items-center gap-2 rounded-full border border-plum/10 px-3.5 py-2 focus-within:border-plum-light">
                <Search size={15} className="text-plum/50" aria-hidden />
                <span className="sr-only">Search your watchlist and TMDb</span>
                <input
                  type="search"
                  value={query}
                  onChange={(e) => onQueryChange(e.target.value)}
                  placeholder="search a movie…"
                  className="w-full bg-transparent text-sm outline-none"
                  autoComplete="off"
                />
                {searching && <LoaderCircle size={15} className="animate-spin text-plum/50" aria-label="Searching" />}
              </label>

              <div className="max-h-60 overflow-y-auto rounded-xl border border-plum/10">
                {!typed ? (
                  // Nothing typed yet: your whole watchlist
                  watchlist.length > 0 ? (
                    <Section title="your watchlist" movies={watchlist} onPick={setMovie} />
                  ) : (
                    <p className="px-3 py-3 text-xs text-plum/60">type a movie name to search TMDb.</p>
                  )
                ) : (
                  <>
                    {watchlistMatches.length > 0 && (
                      <Section title="on your watchlist" movies={watchlistMatches} onPick={setMovie} />
                    )}
                    {tmdbOnly.length > 0 && <Section title="from TMDb" movies={tmdbOnly} onPick={setMovie} />}
                    {watchlistMatches.length === 0 && tmdbOnly.length === 0 && (
                      <p className="px-3 py-3 text-xs text-plum/60">{searching ? "searching…" : "no movies found"}</p>
                    )}
                  </>
                )}
              </div>
            </>
          )}
        </fieldset>

        {/* 2. When */}
        <fieldset>
          <legend className="mb-2 text-xs text-plum/60">when</legend>
          <div className="flex gap-2">
            <label className="flex-1">
              <span className="sr-only">Date</span>
              <input
                type="date"
                value={date}
                min={dayKey(new Date())}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full rounded-xl border border-plum/10 px-3 py-2 text-sm outline-none focus:border-plum-light"
              />
            </label>
            <label className="w-32">
              <span className="sr-only">Time</span>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                required
                className="w-full rounded-xl border border-plum/10 px-3 py-2 text-sm outline-none focus:border-plum-light"
              />
            </label>
          </div>
          <p className="mt-1.5 text-[11px] text-plum/50">
            in your time zone ({open ? localTimeZone() : ""}). everyone sees it in theirs.
          </p>
        </fieldset>

        {/* 3. Note */}
        <label className="flex flex-col gap-1.5">
          <span className="text-xs text-plum/60">note (optional)</span>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={200}
            placeholder="e.g. bring snacks, at my place"
            className="rounded-xl border border-plum/10 px-3 py-2 text-sm outline-none focus:border-plum-light"
          />
        </label>

        {error && (
          <p role="alert" className="rounded-xl bg-berry/10 px-3 py-2 text-xs text-berry">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <button type="button" onClick={close} disabled={pending} className="pill-tab px-4 py-2 text-sm">
            cancel
          </button>
          <button type="submit" disabled={pending} className="btn-pill-primary">
            {pending ? <LoaderCircle size={14} className="animate-spin" aria-hidden /> : <Check size={14} aria-hidden />}
            plan it
          </button>
        </div>
      </form>
    </dialog>
  );
}

// "Amélie" -> "amelie", so matching ignores accents and capitals
function normalize(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function Section({ title, movies, onPick }: { title: string; movies: Movie[]; onPick: (m: Movie) => void }) {
  return (
    <section>
      <h3 className="sticky top-0 z-10 border-b border-plum/5 bg-lilac-soft px-3 py-1.5 text-[11px] font-medium text-plum/60">
        {title}
      </h3>
      <ul>
        {movies.map((m) => (
          <li key={m.id}>
            <button
              type="button"
              onClick={() => onPick(m)}
              className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-lilac-soft"
            >
              <Thumb movie={m} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{m.title}</span>
                <span className="text-xs text-plum/50">{m.releaseYear ?? ""}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Thumb({ movie }: { movie: Movie }) {
  const src = posterUrl(movie.posterPath, "w92");
  return src ? (
    <Image src={src} alt="" width={32} height={48} unoptimized className="h-12 w-8 shrink-0 rounded-md object-cover" />
  ) : (
    <span className={`h-12 w-8 shrink-0 rounded-md ${fallbackGradient(movie.id)}`} />
  );
}

import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { refreshStaleMovies } from "@/lib/movies";
import { requireUserId } from "@/lib/session";
import { AddMovieSearch } from "./add-movie-search";
import { PlaylistFilter } from "./playlist-filter";
import { PosterCard } from "./poster-card";

type Filter = "all" | "unwatched" | "watched";
const FILTERS: Filter[] = ["all", "unwatched", "watched"];

type Props = {
  searchParams: Promise<{ filter?: string; playlist?: string }>;
};

export default async function WatchlistPage({ searchParams }: Props) {
  const userId = await requireUserId();
  const params = await searchParams;
  const filter: Filter = FILTERS.includes(params.filter as Filter) ? (params.filter as Filter) : "all";
  const playlistId = params.playlist || undefined;

  // Keep stored TMDb snapshots fresh (only touches ones older than 30 days)
  await refreshStaleMovies(userId);

  const [items, playlists, allMovieIds] = await Promise.all([
    prisma.watchlistItem.findMany({
      where: {
        userId,
        ...(filter === "watched" && { watched: true }),
        ...(filter === "unwatched" && { watched: false }),
        ...(playlistId && { playlists: { some: { playlistId } } }),
      },
      include: { movie: true, playlists: { select: { playlistId: true } } },
      orderBy: { addedAt: "desc" },
    }),
    prisma.playlist.findMany({
      where: { userId },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    // Everything on your list, so search can show "on your list"
    prisma.watchlistItem.findMany({ where: { userId }, select: { movieId: true } }),
  ]);

  const activePlaylist = playlists.find((p) => p.id === playlistId);
  const hasAnyMovies = allMovieIds.length > 0;

  // Builds a link that changes one filter and keeps the other
  function hrefWith(next: { filter?: Filter; playlist?: string | null }) {
    const sp = new URLSearchParams();
    const f = next.filter ?? filter;
    const p = next.playlist === undefined ? playlistId : next.playlist;
    if (f !== "all") sp.set("filter", f);
    if (p) sp.set("playlist", p);
    const qs = sp.toString();
    return qs ? `/watchlist?${qs}` : "/watchlist";
  }

  return (
    <div className="max-w-5xl">
      <h1 className="mb-4 text-2xl font-bold">your watchlist</h1>

      <AddMovieSearch savedIds={allMovieIds.map((i) => i.movieId)} />

      {/* Filter row: watched tabs on the left, playlist filter on the right */}
      <div className="mt-4 mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {FILTERS.map((f) => (
            <Link
              key={f}
              href={hrefWith({ filter: f })}
              className={f === filter ? "pill-tab-active" : "pill-tab"}
              aria-current={f === filter ? "page" : undefined}
            >
              {f}
            </Link>
          ))}
        </div>
        <PlaylistFilter
          playlists={playlists}
          active={activePlaylist ?? null}
          hrefFor={Object.fromEntries([
            ["", hrefWith({ playlist: null })],
            ...playlists.map((p) => [p.id, hrefWith({ playlist: p.id })]),
          ])}
        />
      </div>

      {items.length > 0 ? (
        <ul className="grid grid-cols-3 gap-3.5 sm:grid-cols-4 lg:grid-cols-6">
          {items.map((item) => (
            <li key={item.id}>
              <PosterCard
                item={{
                  id: item.id,
                  watched: item.watched,
                  movieId: item.movie.id,
                  title: item.movie.title,
                  releaseYear: item.movie.releaseYear,
                  posterPath: item.movie.posterPath,
                  playlistIds: item.playlists.map((p) => p.playlistId),
                }}
                playlists={playlists}
              />
            </li>
          ))}
        </ul>
      ) : (
        <div className="card px-6 py-10 text-center">
          {hasAnyMovies ? (
            <>
              <p className="font-display text-lg font-bold">nothing here yet</p>
              <p className="mt-1 text-sm text-plum/60">
                no movies match{activePlaylist ? ` "${activePlaylist.name}"` : ""} with this filter.
              </p>
            </>
          ) : (
            <>
              <p className="font-display text-lg font-bold">your watchlist is empty</p>
              <p className="mt-1 text-sm text-plum/60">search for a movie above to add your first one.</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}

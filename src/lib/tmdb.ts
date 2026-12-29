import "server-only"; // build fails if this is ever imported into browser code

// All TMDb calls happen on the server so the token never reaches the browser.
const TMDB_API = "https://api.themoviedb.org/3";

export type TmdbMovie = {
  id: number;
  title: string;
  releaseYear: number | null;
  posterPath: string | null;
};

type RawMovie = {
  id: number;
  title: string;
  release_date?: string;
  poster_path?: string | null;
};

function toMovie(raw: RawMovie): TmdbMovie {
  const year = raw.release_date ? Number(raw.release_date.slice(0, 4)) : NaN;
  return {
    id: raw.id,
    title: raw.title,
    releaseYear: Number.isFinite(year) ? year : null,
    posterPath: raw.poster_path ?? null,
  };
}

export class TmdbNotFoundError extends Error {}

async function tmdbFetch<T>(
  path: string,
  params: Record<string, string> = {},
  cacheSeconds = 0, // 0 = always fresh
): Promise<T> {
  const token = process.env.TMDB_READ_ACCESS_TOKEN;
  if (!token) throw new Error("TMDB_READ_ACCESS_TOKEN is missing from .env.local");

  const url = new URL(TMDB_API + path);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}`, accept: "application/json" },
    ...(cacheSeconds > 0 ? { next: { revalidate: cacheSeconds } } : { cache: "no-store" as const }),
  });
  if (res.status === 404) throw new TmdbNotFoundError(`TMDb has no ${path}`);
  if (!res.ok) throw new Error(`TMDb request failed with status ${res.status}`);
  return (await res.json()) as T;
}

export async function searchMovies(query: string): Promise<TmdbMovie[]> {
  const data = await tmdbFetch<{ results: RawMovie[] }>("/search/movie", {
    query,
    include_adult: "false",
    language: "en-US",
    page: "1",
  });
  return data.results.slice(0, 8).map(toMovie);
}

export async function getMovie(id: number): Promise<TmdbMovie> {
  return toMovie(await tmdbFetch<RawMovie>(`/movie/${id}`, { language: "en-US" }));
}

// Everything the movie details page shows. Fetched live (cached for a day),
// never stored in our database.
export type TmdbMovieDetails = TmdbMovie & {
  overview: string;
  tagline: string | null;
  runtime: number | null; // minutes
  genres: string[];
  backdropPath: string | null;
};

type RawDetails = RawMovie & {
  adult?: boolean;
  overview?: string | null;
  tagline?: string | null;
  runtime?: number | null;
  genres?: { id: number; name: string }[];
  backdrop_path?: string | null;
};

// Returns null if TMDb doesn't have it (or it's an adult title, which we never show)
export async function getMovieDetails(id: number): Promise<TmdbMovieDetails | null> {
  let raw: RawDetails;
  try {
    raw = await tmdbFetch<RawDetails>(`/movie/${id}`, { language: "en-US" }, 60 * 60 * 24);
  } catch (error) {
    if (error instanceof TmdbNotFoundError) return null;
    throw error;
  }
  if (raw.adult) return null;
  return {
    ...toMovie(raw),
    overview: raw.overview ?? "",
    tagline: raw.tagline || null,
    runtime: raw.runtime || null,
    genres: (raw.genres ?? []).map((g) => g.name),
    backdropPath: raw.backdrop_path ?? null,
  };
}

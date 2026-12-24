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

async function tmdbFetch<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const token = process.env.TMDB_READ_ACCESS_TOKEN;
  if (!token) throw new Error("TMDB_READ_ACCESS_TOKEN is missing from .env.local");

  const url = new URL(TMDB_API + path);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}`, accept: "application/json" },
    cache: "no-store",
  });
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

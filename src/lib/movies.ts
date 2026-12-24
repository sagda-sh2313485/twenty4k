import "server-only";
import { prisma } from "@/lib/prisma";
import { getMovie } from "@/lib/tmdb";

// We keep only a small snapshot of each TMDb movie and refresh it
// when it's more than 30 days old, so stored data stays current.
const REFRESH_AFTER_MS = 30 * 24 * 60 * 60 * 1000;

function staleCutoff() {
  return new Date(Date.now() - REFRESH_AFTER_MS);
}

// Make sure we have a fresh snapshot of this movie in our database
export async function ensureMovie(id: number) {
  const existing = await prisma.movie.findUnique({ where: { id } });
  if (existing && existing.refreshedAt > staleCutoff()) return existing;

  const movie = await getMovie(id);
  const data = {
    title: movie.title,
    releaseYear: movie.releaseYear,
    posterPath: movie.posterPath,
    refreshedAt: new Date(),
  };
  return prisma.movie.upsert({ where: { id }, create: { id, ...data }, update: data });
}

// Refresh up to `limit` old snapshots on this user's watchlist.
// If TMDb is down, we quietly keep the old data and try again next time.
export async function refreshStaleMovies(userId: string, limit = 10) {
  const stale = await prisma.movie.findMany({
    where: { refreshedAt: { lt: staleCutoff() }, watchlistItems: { some: { userId } } },
    select: { id: true },
    take: limit,
  });
  await Promise.allSettled(stale.map((m) => ensureMovie(m.id)));
}

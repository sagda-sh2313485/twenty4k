"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { ensureMovie } from "@/lib/movies";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { searchMovies, type TmdbMovie } from "@/lib/tmdb";

export type ActionResult = { error?: string };

const tmdbIdSchema = z.number().int().positive();
const idSchema = z.string().min(1).max(64);
const playlistNameSchema = z
  .string()
  .trim()
  .min(1, "Give your playlist a name")
  .max(40, "Playlist names can be at most 40 characters");

function refresh() {
  revalidatePath("/watchlist");
}

// ---------- Search ----------

export async function searchTmdb(query: string): Promise<{ results: TmdbMovie[]; error?: string }> {
  await requireUserId();
  const q = String(query ?? "").trim().slice(0, 100);
  if (q.length < 2) return { results: [] };

  try {
    return { results: await searchMovies(q) };
  } catch {
    return { results: [], error: "Movie search isn't working right now. Try again in a moment." };
  }
}

// ---------- Watchlist ----------

export async function addToWatchlist(tmdbId: number): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = tmdbIdSchema.safeParse(tmdbId);
  if (!parsed.success) return { error: "That movie couldn't be added." };

  try {
    await ensureMovie(parsed.data);
  } catch {
    return { error: "Couldn't load that movie from TMDb. Try again in a moment." };
  }

  // upsert: adding a movie that's already there does nothing instead of failing
  await prisma.watchlistItem.upsert({
    where: { userId_movieId: { userId, movieId: parsed.data } },
    create: { userId, movieId: parsed.data },
    update: {},
  });
  refresh();
  return {};
}

export async function setWatched(itemId: string, watched: boolean): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!idSchema.safeParse(itemId).success) return { error: "Something went wrong." };

  // "where userId" makes sure you can only change your own list
  const { count } = await prisma.watchlistItem.updateMany({
    where: { id: itemId, userId },
    data: { watched: Boolean(watched) },
  });
  if (count === 0) return { error: "That movie isn't on your watchlist anymore." };
  refresh();
  return {};
}

export async function removeFromWatchlist(itemId: string): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!idSchema.safeParse(itemId).success) return { error: "Something went wrong." };

  // Also removes it from your playlists (onDelete: Cascade in the schema)
  await prisma.watchlistItem.deleteMany({ where: { id: itemId, userId } });
  refresh();
  return {};
}

// ---------- Playlists ----------

export async function setInPlaylist(
  itemId: string,
  playlistId: string,
  inPlaylist: boolean,
): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!idSchema.safeParse(itemId).success || !idSchema.safeParse(playlistId).success) {
    return { error: "Something went wrong." };
  }

  // Both the movie and the playlist must be yours
  const [item, playlist] = await Promise.all([
    prisma.watchlistItem.findFirst({ where: { id: itemId, userId }, select: { id: true } }),
    prisma.playlist.findFirst({ where: { id: playlistId, userId }, select: { id: true } }),
  ]);
  if (!item || !playlist) return { error: "That playlist or movie no longer exists." };

  if (inPlaylist) {
    await prisma.playlistItem.upsert({
      where: { playlistId_watchlistItemId: { playlistId, watchlistItemId: itemId } },
      create: { playlistId, watchlistItemId: itemId },
      update: {},
    });
  } else {
    await prisma.playlistItem.deleteMany({ where: { playlistId, watchlistItemId: itemId } });
  }
  refresh();
  return {};
}

// Creates a playlist, and adds the movie to it if itemId is given
export async function createPlaylist(name: string, itemId?: string): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = playlistNameSchema.safeParse(name);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  let playlistId: string;
  try {
    const playlist = await prisma.playlist.create({ data: { userId, name: parsed.data } });
    playlistId = playlist.id;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: "You already have a playlist with that name." };
    }
    throw error;
  }

  if (itemId) return setInPlaylist(itemId, playlistId, true);
  refresh();
  return {};
}

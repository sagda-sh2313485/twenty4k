"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ensureMovie } from "@/lib/movies";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

export type ActionResult = { error?: string };

const tmdbIdSchema = z.number().int().positive();
const ratingSchema = z.number().int().min(1).max(5).nullable();
const noteSchema = z.object({
  note: z.string().trim().max(1000, "Notes can be at most 1000 characters"),
  visibility: z.enum(["PRIVATE", "GROUPS", "SELECTED_GROUPS"]),
  groupIds: z.array(z.string().min(1).max(64)).max(200).default([]),
});

function refresh(tmdbId: number) {
  revalidatePath(`/movies/${tmdbId}`);
  revalidatePath("/watchlist");
}

// Removes the review row if it has neither a rating nor a note
async function cleanUpEmpty(userId: string, movieId: number) {
  await prisma.review.deleteMany({ where: { userId, movieId, rating: null, note: null } });
}

// Set or clear your star rating (null clears it)
export async function setRating(tmdbId: number, rating: number | null): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!tmdbIdSchema.safeParse(tmdbId).success || !ratingSchema.safeParse(rating).success) {
    return { error: "Something went wrong." };
  }

  try {
    await ensureMovie(tmdbId);
  } catch {
    return { error: "Couldn't load that movie from TMDb. Try again in a moment." };
  }

  await prisma.$transaction(async (tx) => {
    await tx.review.upsert({
      where: { userId_movieId: { userId, movieId: tmdbId } },
      create: { userId, movieId: tmdbId, rating },
      update: { rating },
    });
    // Rating a movie means you've watched it: tick it on your watchlist if it's there
    if (rating !== null) {
      await tx.watchlistItem.updateMany({ where: { userId, movieId: tmdbId }, data: { watched: true } });
    }
  });
  if (rating === null) await cleanUpEmpty(userId, tmdbId);

  refresh(tmdbId);
  return {};
}

// Save your note and who can see it
export async function saveNote(
  tmdbId: number,
  input: { note: string; visibility: "PRIVATE" | "GROUPS" | "SELECTED_GROUPS"; groupIds?: string[] },
): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!tmdbIdSchema.safeParse(tmdbId).success) return { error: "Something went wrong." };
  const parsed = noteSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check your note." };
  const { visibility } = parsed.data;

  // You can only share with groups you're an approved member of
  let groupIds: string[] = [];
  if (visibility === "SELECTED_GROUPS") {
    const wanted = [...new Set(parsed.data.groupIds)];
    const mine = await prisma.groupMember.findMany({
      where: { userId, status: "ACTIVE", groupId: { in: wanted } },
      select: { groupId: true },
    });
    groupIds = mine.map((m) => m.groupId);
    if (groupIds.length === 0) return { error: "Pick at least one group, or choose all my groups." };
  }

  try {
    await ensureMovie(tmdbId);
  } catch {
    return { error: "Couldn't load that movie from TMDb. Try again in a moment." };
  }

  const note = parsed.data.note || null;
  await prisma.$transaction([
    prisma.review.upsert({
      where: { userId_movieId: { userId, movieId: tmdbId } },
      create: { userId, movieId: tmdbId, note, visibility },
      update: { note, visibility },
    }),
    // Replace the chosen groups (empty unless "choose groups")
    prisma.reviewShare.deleteMany({ where: { userId, movieId: tmdbId } }),
    prisma.reviewShare.createMany({ data: groupIds.map((groupId) => ({ userId, movieId: tmdbId, groupId })) }),
  ]);
  if (note === null) await cleanUpEmpty(userId, tmdbId);

  refresh(tmdbId);
  return {};
}

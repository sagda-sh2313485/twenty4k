"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { can, getActiveMembership } from "@/lib/groups";
import { ensureMovie } from "@/lib/movies";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

export type ActionResult = { error?: string };

const HOUR = 60 * 60 * 1000;
// RSVPs stay open until 3 hours after start (so latecomers can still say they're there)
const RSVP_GRACE_MS = 3 * HOUR;

const createEventSchema = z.object({
  groupId: z.string().min(1).max(64),
  tmdbId: z.number().int().positive(),
  // The browser converts your local date and time into one universal timestamp
  startsAt: z.iso.datetime({ offset: true }),
  note: z.string().trim().max(200, "Keep the note under 200 characters").optional(),
});

const rsvpSchema = z.enum(["GOING", "MAYBE", "DECLINED"]);

function refresh(groupId: string) {
  revalidatePath(`/groups/${groupId}`);
  revalidatePath("/");
}

export async function createEvent(input: {
  groupId: string;
  tmdbId: number;
  startsAt: string;
  note?: string;
}): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = createEventSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the details." };
  const { groupId, tmdbId, note } = parsed.data;

  const me = await getActiveMembership(groupId, userId);
  if (!me) return { error: "You're not a member of this group." };
  if (!can.createEvents(me.role)) return { error: "Only the owner and admins can plan movie nights." };

  const startsAt = new Date(parsed.data.startsAt);
  const now = Date.now();
  if (startsAt.getTime() < now - 5 * 60 * 1000) return { error: "Pick a time that hasn't passed yet." };
  if (startsAt.getTime() > now + 366 * 24 * HOUR) return { error: "Pick a date within the next year." };

  try {
    await ensureMovie(tmdbId);
  } catch {
    return { error: "Couldn't load that movie from TMDb. Try again in a moment." };
  }

  await prisma.event.create({
    data: {
      groupId,
      movieId: tmdbId,
      startsAt,
      note: note || null,
      createdById: userId,
      rsvps: { create: { userId, status: "GOING" } }, // the planner is going
    },
  });
  refresh(groupId);
  return {};
}

export async function setRsvp(eventId: string, status: string): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsedStatus = rsvpSchema.safeParse(status);
  if (!z.string().min(1).max(64).safeParse(eventId).success || !parsedStatus.success) {
    return { error: "Something went wrong." };
  }

  const event = await prisma.event.findUnique({ where: { id: eventId }, select: { groupId: true, startsAt: true } });
  if (!event) return { error: "That movie night was cancelled." };
  if (!(await getActiveMembership(event.groupId, userId))) return { error: "You're not a member of this group." };
  if (event.startsAt.getTime() + RSVP_GRACE_MS < Date.now()) return { error: "This movie night is over." };

  await prisma.eventRsvp.upsert({
    where: { eventId_userId: { eventId, userId } },
    create: { eventId, userId, status: parsedStatus.data },
    update: { status: parsedStatus.data },
  });
  refresh(event.groupId);
  return {};
}

export async function cancelEvent(eventId: string): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!z.string().min(1).max(64).safeParse(eventId).success) return { error: "Something went wrong." };

  const event = await prisma.event.findUnique({ where: { id: eventId }, select: { groupId: true } });
  if (!event) return {}; // already gone

  const me = await getActiveMembership(event.groupId, userId);
  if (!me || !can.cancelEvents(me.role)) return { error: "Only the owner and admins can cancel movie nights." };

  // RSVPs are removed with it (onDelete: Cascade)
  await prisma.event.delete({ where: { id: eventId } });
  refresh(event.groupId);
  return {};
}

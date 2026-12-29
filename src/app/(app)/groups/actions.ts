"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { can, getActiveMembership, newInviteCode } from "@/lib/groups";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

export type ActionResult = { error?: string };
export type CreateGroupState = { error?: string; name?: string } | undefined;

const idSchema = z.string().min(1).max(64);
const groupNameSchema = z
  .string()
  .trim()
  .min(2, "Group names need at least 2 characters")
  .max(40, "Group names can be at most 40 characters");

function refreshGroup(groupId: string) {
  revalidatePath("/groups");
  revalidatePath(`/groups/${groupId}`);
}

// Loads your role and checks one permission. Returns an error message if not allowed.
async function checkPermission(
  groupId: string,
  userId: string,
  rule: (typeof can)[keyof typeof can],
): Promise<string | null> {
  if (!idSchema.safeParse(groupId).success) return "Something went wrong.";
  const me = await getActiveMembership(groupId, userId);
  if (!me) return "You're not a member of this group.";
  if (!rule(me.role)) return "You don't have permission to do that.";
  return null;
}

// ---------- Creating and joining ----------

export async function createGroup(_prev: CreateGroupState, formData: FormData): Promise<CreateGroupState> {
  const userId = await requireUserId();
  const rawName = String(formData.get("name") ?? "");
  const parsed = groupNameSchema.safeParse(rawName);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message, name: rawName };

  const group = await prisma.group.create({
    data: {
      name: parsed.data,
      inviteCode: newInviteCode(),
      // You're the owner, and approved straight away
      members: { create: { userId, role: "OWNER", status: "ACTIVE", joinedAt: new Date() } },
    },
  });
  revalidatePath("/groups");
  redirect(`/groups/${group.id}`);
}

export async function requestToJoin(inviteCode: string): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!z.string().min(6).max(32).safeParse(inviteCode).success) return { error: "That invite link isn't valid." };

  const group = await prisma.group.findUnique({ where: { inviteCode }, select: { id: true } });
  if (!group) return { error: "That invite link has expired or doesn't exist." };

  // If you already asked or already belong, this changes nothing
  await prisma.groupMember.upsert({
    where: { groupId_userId: { groupId: group.id, userId } },
    create: { groupId: group.id, userId },
    update: {},
  });
  revalidatePath(`/join/${inviteCode}`);
  refreshGroup(group.id);
  return {};
}

export async function cancelRequest(groupId: string): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!idSchema.safeParse(groupId).success) return { error: "Something went wrong." };
  await prisma.groupMember.deleteMany({ where: { groupId, userId, status: "PENDING" } });
  refreshGroup(groupId);
  return {};
}

// ---------- Reviewing requests (owner and admins) ----------

export async function approveRequest(groupId: string, memberUserId: string): Promise<ActionResult> {
  const userId = await requireUserId();
  const denied = await checkPermission(groupId, userId, can.reviewRequests);
  if (denied) return { error: denied };

  const { count } = await prisma.groupMember.updateMany({
    where: { groupId, userId: memberUserId, status: "PENDING" },
    data: { status: "ACTIVE", joinedAt: new Date() },
  });
  if (count === 0) return { error: "That request was already handled." };
  refreshGroup(groupId);
  return {};
}

export async function declineRequest(groupId: string, memberUserId: string): Promise<ActionResult> {
  const userId = await requireUserId();
  const denied = await checkPermission(groupId, userId, can.reviewRequests);
  if (denied) return { error: denied };

  await prisma.groupMember.deleteMany({ where: { groupId, userId: memberUserId, status: "PENDING" } });
  refreshGroup(groupId);
  return {};
}

// ---------- Managing members (owner) ----------

export async function setAdmin(groupId: string, memberUserId: string, makeAdmin: boolean): Promise<ActionResult> {
  const userId = await requireUserId();
  const denied = await checkPermission(groupId, userId, can.manageAdmins);
  if (denied) return { error: denied };

  // Only active members who aren't the owner can be promoted or demoted
  const { count } = await prisma.groupMember.updateMany({
    where: { groupId, userId: memberUserId, status: "ACTIVE", role: { not: "OWNER" } },
    data: { role: makeAdmin ? "ADMIN" : "MEMBER" },
  });
  if (count === 0) return { error: "That member couldn't be updated." };
  refreshGroup(groupId);
  return {};
}

export async function removeMember(groupId: string, memberUserId: string): Promise<ActionResult> {
  const userId = await requireUserId();
  const denied = await checkPermission(groupId, userId, can.removeMembers);
  if (denied) return { error: denied };

  // Remove them and their RSVPs together, so "going" counts stay honest
  const [removed] = await prisma.$transaction([
    prisma.groupMember.deleteMany({ where: { groupId, userId: memberUserId, role: { not: "OWNER" } } }),
    prisma.eventRsvp.deleteMany({ where: { userId: memberUserId, event: { groupId } } }),
  ]);
  if (removed.count === 0) return { error: "That member couldn't be removed." };
  refreshGroup(groupId);
  return {};
}

export async function resetInviteLink(groupId: string): Promise<ActionResult> {
  const userId = await requireUserId();
  const denied = await checkPermission(groupId, userId, can.resetInvite);
  if (denied) return { error: denied };

  await prisma.group.update({ where: { id: groupId }, data: { inviteCode: newInviteCode() } });
  refreshGroup(groupId);
  return {};
}

export async function deleteGroup(groupId: string): Promise<ActionResult> {
  const userId = await requireUserId();
  const denied = await checkPermission(groupId, userId, can.deleteGroup);
  if (denied) return { error: denied };

  // Members are removed with it (onDelete: Cascade)
  await prisma.group.delete({ where: { id: groupId } });
  revalidatePath("/groups");
  redirect("/groups");
}

// ---------- Leaving (admins and members) ----------

export async function leaveGroup(groupId: string): Promise<ActionResult> {
  const userId = await requireUserId();
  const denied = await checkPermission(groupId, userId, can.leave);
  if (denied) {
    return {
      error: denied === "You don't have permission to do that." ? "As the owner, delete the group instead." : denied,
    };
  }

  await prisma.$transaction([
    prisma.groupMember.deleteMany({ where: { groupId, userId, role: { not: "OWNER" } } }),
    prisma.eventRsvp.deleteMany({ where: { userId, event: { groupId } } }),
  ]);
  revalidatePath("/groups");
  redirect("/groups");
}

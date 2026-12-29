import "server-only";
import { randomBytes } from "node:crypto";
import type { GroupRole } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

// 12 random URL-safe characters, e.g. "mK3x_9Qa-LpZ". Too random to guess.
export function newInviteCode(): string {
  return randomBytes(9).toString("base64url");
}

// Your approved membership in a group, or null if you're not an active member
export async function getActiveMembership(groupId: string, userId: string) {
  return prisma.groupMember.findFirst({
    where: { groupId, userId, status: "ACTIVE" },
    select: { role: true },
  });
}

// What each role is allowed to do. One place to read and change the rules.
export const can = {
  seeInviteLink: (role: GroupRole) => role === "OWNER" || role === "ADMIN",
  reviewRequests: (role: GroupRole) => role === "OWNER" || role === "ADMIN",
  manageAdmins: (role: GroupRole) => role === "OWNER",
  removeMembers: (role: GroupRole) => role === "OWNER",
  resetInvite: (role: GroupRole) => role === "OWNER",
  deleteGroup: (role: GroupRole) => role === "OWNER",
  leave: (role: GroupRole) => role !== "OWNER", // the owner deletes the group instead
  createEvents: (role: GroupRole) => role === "OWNER" || role === "ADMIN",
  cancelEvents: (role: GroupRole) => role === "OWNER" || role === "ADMIN",
};

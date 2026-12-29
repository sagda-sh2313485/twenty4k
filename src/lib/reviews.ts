import "server-only";
import { prisma } from "@/lib/prisma";

// Your approved groups, alphabetical
export async function getMyGroups(userId: string) {
  const rows = await prisma.groupMember.findMany({
    where: { userId, status: "ACTIVE" },
    select: { group: { select: { id: true, name: true } } },
    orderBy: { group: { name: "asc" } },
  });
  return rows.map((r) => r.group);
}

// Other people's takes on this movie that you're allowed to see, each with
// the groups it reached you through. Someone's take reaches you through a group
// only if you're BOTH approved members of it and they shared with it:
//   GROUPS          -> any group you both belong to
//   SELECTED_GROUPS -> only the groups they picked
export async function getGroupReviews(movieId: number, userId: string, myGroups: { id: string; name: string }[]) {
  if (myGroups.length === 0) return [];
  const myGroupIds = myGroups.map((g) => g.id);
  const groupName = new Map(myGroups.map((g) => [g.id, g.name]));

  const reviews = await prisma.review.findMany({
    where: {
      movieId,
      userId: { not: userId },
      OR: [
        {
          visibility: "GROUPS",
          user: { memberships: { some: { status: "ACTIVE", groupId: { in: myGroupIds } } } },
        },
        { visibility: "SELECTED_GROUPS", shares: { some: { groupId: { in: myGroupIds } } } },
      ],
    },
    include: {
      user: {
        select: {
          username: true,
          memberships: { where: { status: "ACTIVE", groupId: { in: myGroupIds } }, select: { groupId: true } },
        },
      },
      shares: { where: { groupId: { in: myGroupIds } }, select: { groupId: true } },
    },
    orderBy: { updatedAt: "desc" },
    take: 50,
  });

  return reviews
    .map((r) => {
      const authorGroups = new Set(r.user.memberships.map((m) => m.groupId));
      const via =
        r.visibility === "GROUPS"
          ? [...authorGroups]
          : r.shares.map((s) => s.groupId).filter((id) => authorGroups.has(id)); // they must still be in it
      return {
        userId: r.userId,
        username: r.user.username,
        rating: r.rating,
        note: r.note,
        updatedAt: r.updatedAt,
        groups: via.map((id) => groupName.get(id)!).sort((a, b) => a.localeCompare(b)),
      };
    })
    .filter((r) => r.groups.length > 0);
}

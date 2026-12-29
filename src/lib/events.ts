import "server-only";
import { prisma } from "@/lib/prisma";

// Movie nights still worth showing: upcoming, plus ones that started
// in the last 3 hours (so tonight's doesn't vanish the moment it starts)
export async function getUpcomingEvents(groupId: string) {
  return prisma.event.findMany({
    where: { groupId, startsAt: { gte: new Date(Date.now() - 3 * 60 * 60 * 1000) } },
    include: {
      movie: true,
      createdBy: { select: { username: true } },
      rsvps: { include: { user: { select: { username: true } } } },
    },
    orderBy: { startsAt: "asc" },
    take: 50,
  });
}

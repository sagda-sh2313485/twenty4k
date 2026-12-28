import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { CancelRequestButton } from "./cancel-request-button";
import { CreateGroupForm } from "./create-group-form";

export default async function GroupsPage() {
  const userId = await requireUserId();

  const memberships = await prisma.groupMember.findMany({
    where: { userId },
    include: {
      group: {
        include: { _count: { select: { members: { where: { status: "ACTIVE" } } } } },
      },
    },
    orderBy: { requestedAt: "desc" },
  });

  const active = memberships.filter((m) => m.status === "ACTIVE");
  const pending = memberships.filter((m) => m.status === "PENDING");

  // How many people are waiting for groups you can approve in
  const reviewable = active.filter((m) => m.role !== "MEMBER").map((m) => m.groupId);
  const waiting = reviewable.length
    ? await prisma.groupMember.groupBy({
        by: ["groupId"],
        where: { groupId: { in: reviewable }, status: "PENDING" },
        _count: true,
      })
    : [];
  const waitingFor = new Map(waiting.map((w) => [w.groupId, w._count]));

  return (
    <div className="max-w-3xl">
      <h1 className="mb-1 text-2xl font-bold">your groups</h1>
      <p className="mb-6 text-sm text-plum/60">
        groups are private. friends join with your invite link.
      </p>

      <CreateGroupForm />

      {active.length > 0 ? (
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {active.map(({ group, role }) => {
            const requests = waitingFor.get(group.id) ?? 0;
            return (
              <li key={group.id}>
                <Link
                  href={`/groups/${group.id}`}
                  className="card flex items-center justify-between gap-3 px-4 py-3.5 transition hover:border-plum/25"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{group.name}</p>
                    <p className="text-xs text-plum/60">
                      {group._count.members} {group._count.members === 1 ? "member" : "members"}
                      {role !== "MEMBER" && ` · ${role.toLowerCase()}`}
                    </p>
                    {requests > 0 && (
                      <p className="text-xs text-berry">
                        {requests} join {requests === 1 ? "request" : "requests"}
                      </p>
                    )}
                  </div>
                  <ChevronRight size={16} className="shrink-0 text-plum/40" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="card mt-6 px-6 py-10 text-center">
          <p className="font-display text-lg font-bold">no groups yet</p>
          <p className="mt-1 text-sm text-plum/60">
            make one above, or open an invite link a friend sent you.
          </p>
        </div>
      )}

      {pending.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-sm font-medium text-plum/60">waiting for approval</h2>
          <ul className="flex flex-col gap-2">
            {pending.map(({ group }) => (
              <li key={group.id} className="card flex items-center justify-between gap-3 px-4 py-3">
                <span className="truncate text-sm">{group.name}</span>
                <CancelRequestButton groupId={group.id} groupName={group.name} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

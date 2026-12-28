import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { can, getActiveMembership } from "@/lib/groups";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { DangerZone } from "./danger-zone";
import { InviteBox } from "./invite-box";
import { MemberActions } from "./member-actions";
import { RequestActions } from "./request-actions";

type Props = { params: Promise<{ groupId: string }> };

export default async function GroupPage({ params }: Props) {
  const userId = await requireUserId();
  const { groupId } = await params;

  // Only approved members can see a group. Everyone else gets "not found",
  // so strangers can't even tell whether a group exists.
  const me = await getActiveMembership(groupId, userId);
  if (!me) notFound();

  const group = await prisma.group.findUnique({
    where: { id: groupId },
    include: {
      members: {
        include: { user: { select: { id: true, username: true } } },
        orderBy: [{ role: "asc" }, { joinedAt: "asc" }], // owner, then admins, then members
      },
    },
  });
  if (!group) notFound();

  // Full invite link using this site's address (localhost now, your real domain once deployed)
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const protocol = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const inviteUrl = `${protocol}://${host}/join/${group.inviteCode}`;

  const active = group.members.filter((m) => m.status === "ACTIVE");
  const requests = group.members.filter((m) => m.status === "PENDING");

  return (
    <div className="max-w-5xl">
      <Link href="/groups" className="text-xs text-plum/50 hover:text-plum">
        ← all groups
      </Link>
      <div className="mt-2 mb-6 flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-bold">{group.name}</h1>
        <p className="text-sm text-plum/60">
          {active.length} {active.length === 1 ? "member" : "members"} · you&apos;re {me.role === "OWNER" ? "the owner" : `a${me.role === "ADMIN" ? "n admin" : " member"}`}
        </p>
      </div>

      <div className="flex flex-col gap-6 lg:flex-row">
        {/* Main column */}
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          <section className="card flex items-center gap-4 px-5 py-6">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-lilac text-plum">
              <CalendarDays size={20} aria-hidden />
            </span>
            <div>
              <p className="font-display font-bold">movie nights</p>
              <p className="text-sm text-plum/60">the group calendar and RSVPs are coming next.</p>
            </div>
          </section>

          {can.reviewRequests(me.role) && (
            <section>
              <h2 className="mb-3 text-sm font-medium text-plum/60">
                join requests {requests.length > 0 && <span className="text-berry">({requests.length})</span>}
              </h2>
              {requests.length > 0 ? (
                <ul className="flex flex-col gap-2">
                  {requests.map((r) => (
                    <li key={r.userId} className="card flex items-center gap-3 px-4 py-3">
                      <Avatar name={r.user.username} />
                      <span className="min-w-0 flex-1 truncate text-sm">{r.user.username}</span>
                      <RequestActions groupId={group.id} userId={r.userId} username={r.user.username} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="card px-4 py-3 text-sm text-plum/60">no one is waiting right now.</p>
              )}
            </section>
          )}
        </div>

        {/* Side column */}
        <aside className="flex flex-col gap-6 lg:w-72">
          <section>
            <h2 className="mb-3 text-sm font-medium text-plum/60">members</h2>
            <ul className="flex flex-col gap-2">
              {active.map((m) => (
                <li key={m.userId} className="card flex items-center gap-3 px-3.5 py-2.5">
                  <Avatar name={m.user.username} size={28} />
                  <span className="min-w-0 flex-1 truncate text-sm">
                    {m.user.username}
                    {m.userId === userId && <span className="text-plum/50"> (you)</span>}
                  </span>
                  {m.role === "OWNER" && <RoleTag className="bg-gold/15 text-gold-ink">owner</RoleTag>}
                  {m.role === "ADMIN" && <RoleTag className="bg-lilac text-plum">admin</RoleTag>}
                  {can.manageAdmins(me.role) && m.role !== "OWNER" && (
                    <MemberActions
                      groupId={group.id}
                      userId={m.userId}
                      username={m.user.username}
                      isAdmin={m.role === "ADMIN"}
                    />
                  )}
                </li>
              ))}
            </ul>
          </section>

          {can.seeInviteLink(me.role) && (
            <InviteBox groupId={group.id} inviteUrl={inviteUrl} canReset={can.resetInvite(me.role)} />
          )}

          <DangerZone groupId={group.id} groupName={group.name} isOwner={me.role === "OWNER"} />
        </aside>
      </div>
    </div>
  );
}

function RoleTag({ className, children }: { className: string; children: React.ReactNode }) {
  return <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${className}`}>{children}</span>;
}

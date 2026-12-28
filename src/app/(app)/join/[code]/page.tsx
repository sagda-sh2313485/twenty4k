import Link from "next/link";
import { Clock, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { CancelRequestButton } from "../../groups/cancel-request-button";
import { JoinButton } from "./join-button";

type Props = { params: Promise<{ code: string }> };

// Where invite links land. Logged-out visitors are sent to /login first
// and brought back here afterwards.
export default async function JoinPage({ params }: Props) {
  const userId = await requireUserId();
  const { code } = await params;

  const group = await prisma.group.findUnique({
    where: { inviteCode: code },
    select: {
      id: true,
      name: true,
      _count: { select: { members: { where: { status: "ACTIVE" } } } },
      members: { where: { userId }, select: { status: true } },
    },
  });

  if (!group) {
    return (
      <Shell>
        <p className="font-display text-lg font-bold">this invite link doesn&apos;t work</p>
        <p className="mt-1 text-sm text-plum/60">
          it may have been replaced with a new one. ask whoever sent it for a fresh link.
        </p>
        <Link href="/groups" className="btn-pill-accent mt-5">
          go to your groups
        </Link>
      </Shell>
    );
  }

  const status = group.members[0]?.status;
  const count = group._count.members;

  return (
    <Shell>
      <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-plum-gradient text-white shadow-glossy">
        <Users size={22} aria-hidden />
      </span>
      <p className="mt-4 text-xs text-plum/60">you&apos;re invited to join</p>
      <h1 className="mt-1 text-2xl font-bold">{group.name}</h1>
      <p className="mt-1 text-sm text-plum/60">
        {count} {count === 1 ? "member" : "members"}
      </p>

      <div className="mt-6">
        {status === "ACTIVE" && (
          <Link href={`/groups/${group.id}`} className="btn-pill-primary">
            you&apos;re already in. open the group
          </Link>
        )}
        {status === "PENDING" && (
          <div className="flex flex-col items-center gap-2">
            <p className="flex items-center gap-1.5 text-sm text-emerald">
              <Clock size={15} aria-hidden /> request sent. waiting for approval
            </p>
            <CancelRequestButton groupId={group.id} groupName={group.name} />
          </div>
        )}
        {!status && <JoinButton inviteCode={code} />}
      </div>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return <div className="card mx-auto mt-8 max-w-sm px-6 py-10 text-center">{children}</div>;
}

"use client";

import { useState, useTransition } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { deleteGroup, leaveGroup } from "../actions";

// Owner: delete the group. Everyone else: leave it.
export function DangerZone({ groupId, groupName, isOwner }: { groupId: string; groupName: string; isOwner: boolean }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function confirm() {
    setError(null);
    startTransition(async () => {
      // On success these redirect to /groups, so we only get here on failure
      const res = isOwner ? await deleteGroup(groupId) : await leaveGroup(groupId);
      if (res?.error) setError(res.error);
    });
  }

  return (
    <section className="px-1">
      <button type="button" onClick={() => setOpen(true)} className="text-xs text-plum/50 hover:text-berry">
        {isOwner ? "delete this group" : "leave this group"}
      </button>

      <ConfirmDialog
        open={open}
        title={isOwner ? "delete this group?" : `leave ${groupName}?`}
        message={
          isOwner
            ? `This removes "${groupName}" for everyone, including its members and movie nights. It can't be undone.`
            : "You'll stop seeing its movie nights. You'd need a new invite to come back."
        }
        confirmLabel={isOwner ? "delete group" : "leave group"}
        danger
        requireText={isOwner ? groupName : undefined}
        pending={pending}
        error={error}
        onConfirm={confirm}
        onCancel={() => {
          setOpen(false);
          setError(null);
        }}
      />
    </section>
  );
}

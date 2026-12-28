"use client";

import { useState, useTransition } from "react";
import { approveRequest, declineRequest } from "../actions";

export function RequestActions({ groupId, userId, username }: { groupId: string; userId: string; username: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run(fn: () => Promise<{ error?: string }>) {
    setError(null);
    startTransition(async () => {
      const res = await fn();
      if (res.error) setError(res.error);
    });
  }

  return (
    <div className="flex shrink-0 flex-col items-end gap-1">
      <div className="flex gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => declineRequest(groupId, userId))}
          className="pill-tab hover:text-berry disabled:opacity-50"
          aria-label={`Decline ${username}`}
        >
          decline
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => approveRequest(groupId, userId))}
          className="btn-pill-primary px-3.5 py-1.5 text-xs"
          aria-label={`Approve ${username}`}
        >
          approve
        </button>
      </div>
      {error && <p role="alert" className="text-[11px] text-berry">{error}</p>}
    </div>
  );
}

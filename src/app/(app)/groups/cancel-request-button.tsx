"use client";

import { useTransition } from "react";
import { cancelRequest } from "./actions";

export function CancelRequestButton({ groupId, groupName }: { groupId: string; groupName: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => startTransition(async () => void (await cancelRequest(groupId)))}
      className="shrink-0 text-xs text-plum/60 hover:text-berry disabled:opacity-50"
      aria-label={`Cancel your request to join ${groupName}`}
    >
      {pending ? "cancelling…" : "cancel request"}
    </button>
  );
}

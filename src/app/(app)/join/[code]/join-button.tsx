"use client";

import { useState, useTransition } from "react";
import { requestToJoin } from "../../groups/actions";

export function JoinButton({ inviteCode }: { inviteCode: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const res = await requestToJoin(inviteCode);
            if (res.error) setError(res.error);
          })
        }
        className="btn-pill-primary px-6 py-2.5"
      >
        {pending ? "sending…" : "ask to join"}
      </button>
      {error && <p role="alert" className="text-xs text-berry">{error}</p>}
    </div>
  );
}

"use client";

import { useState, useTransition } from "react";
import { Check, Copy, RefreshCw } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { resetInviteLink } from "../actions";

export function InviteBox({
  groupId,
  inviteUrl,
  canReset,
}: {
  groupId: string;
  inviteUrl: string;
  canReset: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [confirmReset, setConfirmReset] = useState(false);

  const link = inviteUrl;

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Couldn't copy. Select the link and copy it yourself.");
    }
  }

  function reset() {
    setError(null);
    startTransition(async () => {
      const res = await resetInviteLink(groupId);
      if (res.error) setError(res.error);
      else setConfirmReset(false);
    });
  }

  return (
    <section className="card p-4">
      <h2 className="text-sm font-medium">invite link</h2>
      <p className="mt-1 text-xs text-plum/60">anyone with this link can ask to join. you approve them.</p>

      <div className="mt-3 flex items-center gap-2">
        <input
          readOnly
          value={link}
          aria-label="Invite link"
          onFocus={(e) => e.target.select()}
          className="min-w-0 flex-1 rounded-lg border border-plum/10 bg-lilac-soft px-2.5 py-1.5 text-xs text-plum/80"
        />
        <button
          type="button"
          onClick={copy}
          className="btn-pill-accent shrink-0 px-3 py-1.5 text-xs"
          aria-label="Copy invite link"
        >
          {copied ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
          {copied ? "copied" : "copy"}
        </button>
      </div>

      {canReset && (
        <button
          type="button"
          onClick={() => setConfirmReset(true)}
          disabled={pending}
          className="mt-3 flex items-center gap-1.5 text-xs text-plum/60 hover:text-berry disabled:opacity-50"
        >
          <RefreshCw size={12} aria-hidden className={pending ? "animate-spin" : ""} />
          make a new link
        </button>
      )}
      {error && !confirmReset && <p role="alert" className="mt-2 text-xs text-berry">{error}</p>}

      <ConfirmDialog
        open={confirmReset}
        title="make a new invite link?"
        message="The current link will stop working. Anyone who hasn't used it yet will need the new one."
        confirmLabel="make new link"
        pending={pending}
        error={error}
        onConfirm={reset}
        onCancel={() => {
          setConfirmReset(false);
          setError(null);
        }}
      />
    </section>
  );
}

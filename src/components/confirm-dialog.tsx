"use client";

import { useEffect, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";

// A styled replacement for the browser's confirm() and prompt() popups.
// Uses the built-in <dialog> element, which handles focus, the Escape key
// and screen readers for us.
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel = "cancel",
  danger = false,
  requireText, // if set, the person must type this exactly to enable the button
  pending = false,
  error,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: React.ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  requireText?: string;
  pending?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [typed, setTyped] = useState("");

  // Open and close the real dialog when `open` changes
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const canConfirm = !pending && (!requireText || typed.trim() === requireText);

  function cancel() {
    if (pending) return;
    setTyped("");
    onCancel();
  }

  return (
    <dialog
      ref={ref}
      // Escape key: let React decide, so state stays in sync
      onCancel={(e) => {
        e.preventDefault();
        cancel();
      }}
      // Clicking the dimmed area outside the box closes it
      onClick={(e) => {
        if (e.target === ref.current) cancel();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-plum/10 bg-white p-0 text-plum shadow-xl shadow-plum/20 backdrop:bg-plum/30 backdrop:backdrop-blur-[2px]"
    >
      <form
        method="dialog"
        onSubmit={(e) => {
          e.preventDefault();
          if (canConfirm) onConfirm();
        }}
        className="p-6"
      >
        <h2 className="font-display text-lg font-bold">{title}</h2>
        <div className="mt-2 text-sm leading-relaxed text-plum/70">{message}</div>

        {requireText && (
          <label className="mt-4 flex flex-col gap-1.5">
            <span className="text-xs text-plum/60">
              type <span className="font-medium text-plum">{requireText}</span> to confirm
            </span>
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoComplete="off"
              className="rounded-xl border border-plum/10 px-3 py-2 text-sm outline-none focus:border-plum-light"
            />
          </label>
        )}

        {error && (
          <p role="alert" className="mt-3 rounded-xl bg-berry/10 px-3 py-2 text-xs text-berry">
            {error}
          </p>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={cancel} disabled={pending} className="pill-tab px-4 py-2 text-sm">
            {cancelLabel}
          </button>
          <button
            type="submit"
            disabled={!canConfirm}
            className={`btn-pill ${
              danger ? "bg-berry text-white" : "bg-emerald-btn text-emerald-soft shadow-glossy-btn"
            }`}
          >
            {pending && <LoaderCircle size={14} className="animate-spin" aria-hidden />}
            {confirmLabel}
          </button>
        </div>
      </form>
    </dialog>
  );
}

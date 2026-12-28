"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Ellipsis } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { removeMember, setAdmin } from "../actions";

// The owner's "⋯" menu on each member: make/remove admin, remove from group
export function MemberActions({
  groupId,
  userId,
  username,
  isAdmin,
}: {
  groupId: string;
  userId: string;
  username: string;
  isAdmin: boolean;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const menuRef = useRef<HTMLDivElement>(null);

  // Close the menu on an outside click or Escape
  useEffect(() => {
    if (!menuOpen) return;
    function onClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  function toggleAdmin() {
    setMenuOpen(false);
    setError(null);
    startTransition(async () => {
      const res = await setAdmin(groupId, userId, !isAdmin);
      if (res.error) setError(res.error);
    });
  }

  function remove() {
    setError(null);
    startTransition(async () => {
      const res = await removeMember(groupId, userId);
      if (res.error) setError(res.error);
      else setConfirmRemove(false);
    });
  }

  return (
    <div ref={menuRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setMenuOpen((o) => !o)}
        disabled={pending}
        aria-expanded={menuOpen}
        aria-haspopup="menu"
        aria-label={`Options for ${username}`}
        className="rounded-lg p-1 text-plum/40 transition hover:bg-lilac-soft hover:text-plum disabled:opacity-50"
      >
        <Ellipsis size={16} aria-hidden />
      </button>

      {menuOpen && (
        <div
          role="menu"
          className="card absolute top-full right-0 z-20 mt-1 w-44 overflow-hidden py-1 shadow-lg shadow-plum/10"
        >
          <button type="button" role="menuitem" onClick={toggleAdmin} className="w-full px-3.5 py-2 text-left text-sm hover:bg-lilac-soft">
            {isAdmin ? "remove admin" : "make admin"}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMenuOpen(false);
              setConfirmRemove(true);
            }}
            className="w-full px-3.5 py-2 text-left text-sm text-berry hover:bg-lilac-soft"
          >
            remove from group
          </button>
        </div>
      )}

      {error && !confirmRemove && (
        <p role="alert" className="absolute top-full right-0 mt-1 w-44 text-right text-[11px] text-berry">
          {error}
        </p>
      )}

      <ConfirmDialog
        open={confirmRemove}
        title={`remove ${username}?`}
        message={`${username} will lose access to this group. They'd need a new invite to come back.`}
        confirmLabel="remove"
        danger
        pending={pending}
        error={error}
        onConfirm={remove}
        onCancel={() => {
          setConfirmRemove(false);
          setError(null);
        }}
      />
    </div>
  );
}

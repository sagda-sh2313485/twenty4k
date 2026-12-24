"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bookmark, Check, ChevronDown } from "lucide-react";

// The "playlist" filter pill in the top-right of the watchlist
export function PlaylistFilter({
  playlists,
  active,
  hrefFor, // "" = all movies, otherwise playlist id -> link
}: {
  playlists: { id: string; name: string }[];
  active: { id: string; name: string } | null;
  hrefFor: Record<string, string>;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className={`flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs ${
          active ? "border-gold bg-gold/15 text-gold-ink" : "border-plum/10 bg-white text-berry"
        }`}
      >
        <Bookmark size={13} aria-hidden fill={active ? "currentColor" : "none"} />
        <span className="max-w-32 truncate">{active ? active.name : "playlist"}</span>
        <ChevronDown size={13} aria-hidden />
      </button>

      {open && (
        <div role="menu" className="card absolute top-full right-0 z-20 mt-2 w-56 overflow-hidden shadow-lg shadow-plum/10">
          <MenuLink href={hrefFor[""]} checked={!active} onPick={() => setOpen(false)}>
            all movies
          </MenuLink>
          {playlists.map((p) => (
            <MenuLink key={p.id} href={hrefFor[p.id]} checked={active?.id === p.id} onPick={() => setOpen(false)}>
              {p.name}
            </MenuLink>
          ))}
          {playlists.length === 0 && (
            <p className="border-t border-plum/10 px-4 py-2.5 text-xs text-plum/60">
              no playlists yet. tap the bookmark on a movie to make one.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function MenuLink({
  href,
  checked,
  onPick,
  children,
}: {
  href: string;
  checked: boolean;
  onPick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      role="menuitemradio"
      aria-checked={checked}
      onClick={onPick}
      className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm hover:bg-lilac-soft"
    >
      <span className="truncate">{children}</span>
      {checked && <Check size={14} className="shrink-0 text-emerald" aria-hidden />}
    </Link>
  );
}

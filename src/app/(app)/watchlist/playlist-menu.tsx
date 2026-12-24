"use client";

import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { Bookmark, Check, Plus } from "lucide-react";
import { createPlaylist, setInPlaylist } from "./actions";

// The bookmark badge and its "add to playlist" menu.
// Phones get a sheet from the bottom of the screen; bigger screens get a small popover.
export function PlaylistMenu({
  itemId,
  movieTitle,
  playlists,
  initialSelected,
}: {
  itemId: string;
  movieTitle: string;
  playlists: { id: string; name: string }[];
  initialSelected: string[];
}) {
  const [open, setOpen] = useState(false);
  // Shows your tick immediately, then follows the saved data from the server
  const [selected, toggleSelected] = useOptimistic(initialSelected, (current: string[], id: string) =>
    current.includes(id) ? current.filter((x) => x !== id) : [...current, id],
  );
  const [newName, setNewName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false);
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

  function toggle(playlistId: string) {
    const isIn = selected.includes(playlistId);
    setError(null);
    startTransition(async () => {
      toggleSelected(playlistId);
      const res = await setInPlaylist(itemId, playlistId, !isIn);
      if (res.error) setError(res.error); // the tick flips back on its own
    });
  }

  function create(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await createPlaylist(newName, itemId);
      if (res.error) setError(res.error);
      else setNewName("");
    });
  }

  const inAny = selected.length > 0;

  return (
    <div ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={`Playlists for ${movieTitle}`}
        className={`badge-circle transition ${
          inAny ? "bg-gold text-gold-ink" : "bg-white/80 text-plum/60 hover:text-gold"
        }`}
      >
        <Bookmark size={12} strokeWidth={2.5} fill={inAny ? "currentColor" : "none"} aria-hidden />
      </button>

      {open && (
        <>
          {/* Dimmed backdrop, phones only */}
          <button
            type="button"
            aria-label="Close"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-30 bg-plum/20 sm:hidden"
          />
          <div
            role="dialog"
            aria-label={`Add ${movieTitle} to a playlist`}
            className="card fixed inset-x-0 bottom-0 z-40 rounded-b-none shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:bottom-auto sm:top-full sm:mt-2 sm:w-60 sm:rounded-2xl sm:shadow-lg sm:shadow-plum/10"
          >
            <div className="px-4 pt-3 pb-2">
              <p className="font-display text-sm font-bold">add to playlist</p>
              <p className="truncate text-xs text-plum/50">{movieTitle}</p>
            </div>

            {playlists.length > 0 ? (
              <ul className="max-h-56 overflow-y-auto border-t border-plum/10">
                {playlists.map((p) => {
                  const checked = selected.includes(p.id);
                  return (
                    <li key={p.id}>
                      <button
                        type="button"
                        role="menuitemcheckbox"
                        aria-checked={checked}
                        onClick={() => toggle(p.id)}
                        className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-sm hover:bg-lilac-soft"
                      >
                        <span className="truncate">{p.name}</span>
                        <span
                          className={`flex size-[18px] shrink-0 items-center justify-center rounded-md ${
                            checked ? "bg-emerald text-emerald-soft" : "border-[1.5px] border-plum/25"
                          }`}
                        >
                          {checked && <Check size={12} strokeWidth={3} aria-hidden />}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="border-t border-plum/10 px-4 py-2.5 text-xs text-plum/60">
                no playlists yet. make your first one below.
              </p>
            )}

            <form onSubmit={create} className="flex items-center gap-2 border-t border-plum/10 px-3 py-2.5">
              <label className="sr-only" htmlFor={`new-playlist-${itemId}`}>
                New playlist name
              </label>
              <input
                id={`new-playlist-${itemId}`}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="new playlist name"
                maxLength={40}
                className="min-w-0 flex-1 rounded-lg border border-plum/10 px-2.5 py-1.5 text-xs outline-none focus:border-plum-light"
              />
              <button
                type="submit"
                disabled={pending || newName.trim().length === 0}
                className="flex items-center gap-1 text-xs font-medium text-berry disabled:opacity-40"
              >
                <Plus size={13} aria-hidden /> create
              </button>
            </form>

            {error && (
              <p className="px-4 pb-3 text-xs text-berry" role="alert">
                {error}
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}

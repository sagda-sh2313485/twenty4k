"use client";

import { useState, useTransition } from "react";
import { Check } from "lucide-react";
import { saveNote } from "./actions";
import { StarRating } from "./star-rating";
import { VisibilityPicker, type Visibility } from "./visibility-picker";

export function YourTake({
  tmdbId,
  watched,
  initialRating,
  initialNote,
  initialVisibility,
  initialGroupIds,
  groups,
}: {
  tmdbId: number;
  watched: boolean;
  initialRating: number | null;
  initialNote: string;
  initialVisibility: Visibility;
  initialGroupIds: string[];
  groups: { id: string; name: string }[];
}) {
  const [note, setNote] = useState(initialNote);
  const [visibility, setVisibility] = useState<Visibility>(initialVisibility);
  const [selected, setSelected] = useState<string[]>(initialGroupIds);
  const [saved, setSaved] = useState({ note: initialNote, visibility: initialVisibility, selected: initialGroupIds });
  const [justSaved, setJustSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const sameGroups = [...selected].sort().join() === [...saved.selected].sort().join();
  const changed =
    note.trim() !== saved.note.trim() ||
    visibility !== saved.visibility ||
    (visibility === "SELECTED_GROUPS" && !sameGroups);
  const missingGroups = visibility === "SELECTED_GROUPS" && selected.length === 0;

  function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const groupIds = visibility === "SELECTED_GROUPS" ? selected : [];
      const res = await saveNote(tmdbId, { note, visibility, groupIds });
      if (res.error) return setError(res.error);
      setSaved({ note: note.trim(), visibility, selected: groupIds });
      setNote(note.trim());
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 1800);
    });
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <StarRating tmdbId={tmdbId} initial={initialRating} />
        {watched && <span className="ml-auto rounded-full bg-mint-dark px-2.5 py-1 text-[11px] text-emerald">watched</span>}
      </div>

      <label htmlFor="note" className="sr-only">
        Your note
      </label>
      <textarea
        id="note"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        maxLength={1000}
        rows={4}
        placeholder="what stayed with you? a favorite scene, a line, who you watched it with…"
        className="w-full resize-y rounded-2xl border border-transparent bg-lilac-soft/70 px-4 py-3 text-sm leading-relaxed outline-none placeholder:text-plum/40 focus:border-plum-light focus:bg-white"
      />

      <VisibilityPicker
        visibility={visibility}
        onVisibility={setVisibility}
        selected={selected}
        onSelected={setSelected}
        groups={groups}
      />

      <div className="flex items-center justify-end gap-3">
        <span className="text-[11px] text-plum/40">{note.length}/1000</span>
        <button type="submit" disabled={pending || !changed || missingGroups} className="btn-pill-primary px-4 py-1.5 text-xs">
          {justSaved ? (
            <>
              <Check size={13} aria-hidden /> saved
            </>
          ) : pending ? (
            "saving…"
          ) : (
            "save"
          )}
        </button>
      </div>

      {missingGroups && <p className="-mt-1 text-right text-[11px] text-plum/50">pick at least one group</p>}
      {error && (
        <p role="alert" className="text-xs text-berry">
          {error}
        </p>
      )}
    </form>
  );
}

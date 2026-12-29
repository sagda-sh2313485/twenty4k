"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, ChevronDown, ChevronUp, Lock, Users } from "lucide-react";

export type Visibility = "PRIVATE" | "GROUPS" | "SELECTED_GROUPS";

const FIRST_PILLS = 6; // show this many groups before "+N more"

export function VisibilityPicker({
  visibility,
  onVisibility,
  selected,
  onSelected,
  groups,
}: {
  visibility: Visibility;
  onVisibility: (v: Visibility) => void;
  selected: string[];
  onSelected: (ids: string[]) => void;
  groups: { id: string; name: string }[];
}) {
  const [showAll, setShowAll] = useState(false);
  const shared = visibility !== "PRIVATE";

  function toggle(id: string) {
    onSelected(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  }

  // Keep chosen groups visible even when the list is folded
  const ordered = [...groups.filter((g) => selected.includes(g.id)), ...groups.filter((g) => !selected.includes(g.id))];
  const visible = showAll ? ordered : ordered.slice(0, FIRST_PILLS);
  const hidden = ordered.length - visible.length;

  return (
    <div>
      <div role="radiogroup" aria-label="Who can see your rating and note" className="inline-flex rounded-full border border-plum/15 bg-white p-0.5 text-xs">
        <button
          type="button"
          role="radio"
          aria-checked={!shared}
          onClick={() => onVisibility("PRIVATE")}
          className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 transition ${!shared ? "bg-plum text-lilac" : "text-plum/60 hover:text-plum"}`}
        >
          <Lock size={12} aria-hidden /> only me
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={shared}
          onClick={() => !shared && onVisibility(selected.length > 0 ? "SELECTED_GROUPS" : "GROUPS")}
          className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 transition ${shared ? "bg-plum text-lilac" : "text-plum/60 hover:text-plum"}`}
        >
          <Users size={12} aria-hidden /> my groups
          {shared ? <ChevronUp size={12} aria-hidden /> : <ChevronDown size={12} aria-hidden />}
        </button>
      </div>

      {shared && (
        <div className="mt-2 rounded-2xl bg-lilac-soft p-3">
          {groups.length === 0 ? (
            <p className="text-xs text-plum/70">
              you&apos;re not in any groups yet.{" "}
              <Link href="/groups" className="text-berry underline">
                make or join one
              </Link>{" "}
              to share your takes.
            </p>
          ) : (
            <>
              <div role="radiogroup" aria-label="Which groups" className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
                <Radio checked={visibility === "GROUPS"} onClick={() => onVisibility("GROUPS")}>
                  all my groups
                </Radio>
                <Radio checked={visibility === "SELECTED_GROUPS"} onClick={() => onVisibility("SELECTED_GROUPS")}>
                  choose groups
                </Radio>
              </div>

              {visibility === "SELECTED_GROUPS" && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {visible.map((g) => {
                    const on = selected.includes(g.id);
                    return (
                      <button
                        key={g.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggle(g.id)}
                        className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] transition ${
                          on ? "border-emerald bg-emerald text-emerald-soft" : "border-plum/15 bg-white text-plum/70 hover:border-plum/30"
                        }`}
                      >
                        {on && <Check size={11} strokeWidth={3} aria-hidden />}
                        {g.name}
                      </button>
                    );
                  })}
                  {hidden > 0 && (
                    <button type="button" onClick={() => setShowAll(true)} className="rounded-full px-2.5 py-1 text-[11px] text-plum-light hover:underline">
                      +{hidden} more
                    </button>
                  )}
                  {showAll && ordered.length > FIRST_PILLS && (
                    <button type="button" onClick={() => setShowAll(false)} className="rounded-full px-2.5 py-1 text-[11px] text-plum-light hover:underline">
                      show less
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

function Radio({ checked, onClick, children }: { checked: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" role="radio" aria-checked={checked} onClick={onClick} className={`flex items-center gap-1.5 ${checked ? "text-plum" : "text-plum/60 hover:text-plum"}`}>
      <span className={`size-3 rounded-full border-[1.5px] ${checked ? "border-[4px] border-plum" : "border-plum/30"}`} aria-hidden />
      {children}
    </button>
  );
}

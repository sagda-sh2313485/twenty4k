import { Avatar, bubbleBackground } from "@/components/avatar";
import { Stars } from "@/components/stars";
import { GroupLabel } from "./group-label";

export type GroupNote = {
  userId: string;
  username: string;
  rating: number | null;
  note: string | null;
  groups: string[];
};

// Other people's takes as glossy chat bubbles, each in that person's color
export function GroupNotes({ notes }: { notes: GroupNote[] }) {
  if (notes.length === 0) {
    return (
      <p className="text-sm text-plum/60">
        no one in your groups has shared a take on this movie yet.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {notes.map((n) => (
        <li key={n.userId} className="flex items-end gap-2">
          <Avatar name={n.username} size={28} />
          <div
            className="min-w-0 rounded-2xl rounded-bl-md px-3.5 py-2.5 shadow-[inset_0_1px_0_rgb(255_255_255/0.7)]"
            style={{ background: bubbleBackground(n.username) }}
          >
            {n.note && <p className="text-sm leading-relaxed whitespace-pre-line">{n.note}</p>}
            <p className={`flex flex-wrap items-center gap-x-1.5 text-[11px] text-plum/55 ${n.note ? "mt-1" : ""}`}>
              <span className="font-medium text-plum/80">{n.username}</span>
              {n.rating && (
                <>
                  <span aria-hidden>·</span>
                  <Stars rating={n.rating} size={11} />
                </>
              )}
              <span aria-hidden>·</span>
              <GroupLabel groups={n.groups} />
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

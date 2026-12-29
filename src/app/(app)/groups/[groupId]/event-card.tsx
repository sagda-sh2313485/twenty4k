"use client";

import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { Ellipsis } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { formatEventTime } from "@/lib/dates";
import { fallbackGradient, posterUrl } from "@/lib/posters";
import { cancelEvent, setRsvp } from "../event-actions";

export type Rsvp = "GOING" | "MAYBE" | "DECLINED";

export type EventView = {
  id: string;
  startsAt: string; // ISO, UTC
  note: string | null;
  createdBy: string | null;
  movie: { id: number; title: string; releaseYear: number | null; posterPath: string | null };
  rsvps: { userId: string; username: string; status: Rsvp }[];
};

const CHOICES: { value: Rsvp; label: string; active: string }[] = [
  { value: "GOING", label: "going", active: "bg-emerald-btn text-emerald-soft shadow-glossy-btn" },
  { value: "MAYBE", label: "maybe", active: "bg-gold-btn text-gold-ink shadow-glossy-btn" },
  { value: "DECLINED", label: "can't", active: "bg-plum text-lilac" },
];

export function EventCard({
  event,
  currentUserId,
  currentUsername,
  canCancel,
}: {
  event: EventView;
  currentUserId: string;
  currentUsername: string;
  canCancel: boolean;
}) {
  const saved = event.rsvps.find((r) => r.userId === currentUserId)?.status ?? null;
  const [mine, setMine] = useOptimistic<Rsvp | null>(saved);
  const [error, setError] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [pending, startTransition] = useTransition();
  const menuRef = useRef<HTMLDivElement>(null);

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

  function choose(status: Rsvp) {
    if (status === mine) return;
    setError(null);
    startTransition(async () => {
      setMine(status); // show it right away
      const res = await setRsvp(event.id, status);
      if (res.error) setError(res.error); // flips back on its own
    });
  }

  function cancel() {
    setError(null);
    startTransition(async () => {
      const res = await cancelEvent(event.id);
      if (res.error) setError(res.error);
      else setConfirmCancel(false);
    });
  }

  // Counts reflect your choice immediately, before the server confirms
  const others = event.rsvps.filter((r) => r.userId !== currentUserId);
  const going = others.filter((r) => r.status === "GOING").map((r) => r.username);
  const maybeCount = others.filter((r) => r.status === "MAYBE").length + (mine === "MAYBE" ? 1 : 0);
  const goingNames = mine === "GOING" ? ["you", ...going] : going;
  const goingAvatars = [
    ...(mine === "GOING" ? [{ key: "me", name: currentUsername }] : []),
    ...going.map((name) => ({ key: name, name })),
  ];
  const src = posterUrl(event.movie.posterPath, "w185");

  return (
    <article className="card flex gap-4 p-4">
      <Link
        href={`/movies/${event.movie.id}`}
        aria-label={`Open ${event.movie.title}`}
        className={`relative h-[96px] w-16 shrink-0 overflow-hidden rounded-xl shadow-glossy transition hover:brightness-105 ${
          src ? "bg-lilac" : fallbackGradient(event.movie.id)
        }`}
      >
        {src && <Image src={src} alt="" fill unoptimized sizes="64px" className="object-cover" />}
      </Link>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <span className="rounded-full bg-mint-dark px-2.5 py-1 text-[11px] text-emerald">
              {formatEventTime(event.startsAt)}
            </span>
            <h3 className="mt-2 truncate font-display text-base font-bold">
              <Link href={`/movies/${event.movie.id}`} className="hover:underline">
                {event.movie.title}
              </Link>
            </h3>
          </div>

          {canCancel && (
            <div ref={menuRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                aria-label={`Options for ${event.movie.title} movie night`}
                className="rounded-lg p-1 text-plum/40 hover:bg-lilac-soft hover:text-plum"
              >
                <Ellipsis size={16} aria-hidden />
              </button>
              {menuOpen && (
                <div role="menu" className="card absolute top-full right-0 z-20 mt-1 w-44 overflow-hidden py-1 shadow-lg shadow-plum/10">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      setConfirmCancel(true);
                    }}
                    className="w-full px-3.5 py-2 text-left text-sm text-berry hover:bg-lilac-soft"
                  >
                    cancel movie night
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <p className="mt-1 text-xs text-plum/60">
          {goingNames.length === 0 ? "no one going yet" : `${goingNames.length} going`}
          {maybeCount > 0 && ` · ${maybeCount} maybe`}
          {event.createdBy && ` · planned by ${event.createdBy}`}
        </p>
        {event.note && <p className="mt-1.5 text-sm text-plum/80">{event.note}</p>}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          {/* Who's going */}
          <div className="flex -space-x-1.5" aria-label={`Going: ${goingNames.join(", ") || "no one yet"}`}>
            {goingAvatars.slice(0, 5).map((a) => (
              <span key={a.key} className="rounded-full ring-2 ring-white">
                <Avatar name={a.name} size={22} />
              </span>
            ))}
            {goingNames.length > 5 && (
              <span className="flex size-[22px] items-center justify-center rounded-full bg-lilac text-[10px] ring-2 ring-white">
                +{goingNames.length - 5}
              </span>
            )}
          </div>

          {/* Your answer */}
          <div role="radiogroup" aria-label="Your RSVP" className="flex rounded-full border border-plum/10 bg-white p-0.5">
            {CHOICES.map((c) => (
              <button
                key={c.value}
                type="button"
                role="radio"
                aria-checked={mine === c.value}
                onClick={() => choose(c.value)}
                className={`rounded-full px-3 py-1 text-xs transition ${
                  mine === c.value ? c.active : "text-plum/60 hover:text-plum"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {error && !confirmCancel && (
          <p role="alert" className="mt-2 text-xs text-berry">
            {error}
          </p>
        )}
      </div>

      <ConfirmDialog
        open={confirmCancel}
        title="cancel this movie night?"
        message={`${event.movie.title} on ${formatEventTime(event.startsAt)} will be removed for everyone, along with their RSVPs.`}
        confirmLabel="cancel movie night"
        cancelLabel="keep it"
        danger
        pending={pending}
        error={error}
        onConfirm={cancel}
        onCancel={() => {
          setConfirmCancel(false);
          setError(null);
        }}
      />
    </article>
  );
}

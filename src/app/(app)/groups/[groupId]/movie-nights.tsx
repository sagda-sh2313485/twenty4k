"use client";

import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { addDays, dayKey, formatWeekday, startOfWeek } from "@/lib/dates";
import type { TmdbMovie } from "@/lib/tmdb";
import { useIsClient } from "@/lib/use-is-client";
import { CreateEventDialog } from "./create-event-dialog";
import { EventCard, type EventView } from "./event-card";

export function MovieNights({
  groupId,
  events,
  watchlist,
  currentUserId,
  currentUsername,
  canManage,
}: {
  groupId: string;
  events: EventView[];
  watchlist: TmdbMovie[];
  currentUserId: string;
  currentUsername: string;
  canManage: boolean;
}) {
  const isClient = useIsClient();
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-sm font-medium text-plum/60">movie nights</h2>
        {canManage && (
          <button type="button" onClick={() => setCreating(true)} className="btn-pill-accent px-3.5 py-1.5 text-xs">
            <Plus size={14} aria-hidden /> plan a movie night
          </button>
        )}
      </div>

      {/* Dates depend on your time zone, so wait for the browser before showing them */}
      {isClient ? (
        <Calendar
          events={events}
          weekOffset={weekOffset}
          setWeekOffset={setWeekOffset}
          selectedDay={selectedDay}
          setSelectedDay={setSelectedDay}
          renderEvent={(e) => (
            <EventCard
              key={e.id}
              event={e}
              currentUserId={currentUserId}
              currentUsername={currentUsername}
              canCancel={canManage}
            />
          )}
          canManage={canManage}
        />
      ) : (
        <div className="card h-40 animate-pulse" aria-hidden />
      )}

      {canManage && isClient && (
        <CreateEventDialog open={creating} onClose={() => setCreating(false)} groupId={groupId} watchlist={watchlist} />
      )}
    </section>
  );
}

function Calendar({
  events,
  weekOffset,
  setWeekOffset,
  selectedDay,
  setSelectedDay,
  renderEvent,
  canManage,
}: {
  events: EventView[];
  weekOffset: number;
  setWeekOffset: (n: number) => void;
  selectedDay: string | null;
  setSelectedDay: (d: string | null) => void;
  renderEvent: (e: EventView) => React.ReactNode;
  canManage: boolean;
}) {
  const today = new Date();
  const todayKey = dayKey(today);
  const weekStart = addDays(startOfWeek(today), weekOffset * 7);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const daysWithEvents = new Set(events.map((e) => dayKey(new Date(e.startsAt))));
  const shown = selectedDay ? events.filter((e) => dayKey(new Date(e.startsAt)) === selectedDay) : events;

  return (
    <>
      {/* Week strip */}
      <div className="card mb-4 flex items-center gap-1 p-2">
        <button
          type="button"
          onClick={() => setWeekOffset(weekOffset - 1)}
          disabled={weekOffset <= 0}
          aria-label="Previous week"
          className="rounded-lg p-1.5 text-plum/50 hover:bg-lilac-soft disabled:opacity-30"
        >
          <ChevronLeft size={16} aria-hidden />
        </button>

        <div className="grid flex-1 grid-cols-7 gap-1">
          {days.map((d) => {
            const key = dayKey(d);
            const isSelected = key === selectedDay;
            const isToday = key === todayKey;
            const isPast = key < todayKey;
            const hasEvent = daysWithEvents.has(key);
            return (
              <button
                key={key}
                type="button"
                disabled={isPast}
                onClick={() => setSelectedDay(isSelected ? null : key)}
                aria-pressed={isSelected}
                aria-label={`${d.toDateString()}${hasEvent ? ", has a movie night" : ""}`}
                className={`flex flex-col items-center gap-0.5 rounded-xl py-1.5 transition disabled:opacity-35 ${
                  isSelected ? "bg-plum text-white" : "hover:bg-lilac-soft"
                }`}
              >
                <span className={`text-[11px] ${isSelected ? "text-lilac" : "text-plum/50"}`}>{formatWeekday(d)}</span>
                <span className={`text-sm ${isToday && !isSelected ? "font-bold text-plum-light" : ""}`}>
                  {d.getDate()}
                </span>
                <span
                  className={`size-1.5 rounded-full ${hasEvent ? (isSelected ? "bg-gold" : "bg-berry") : "bg-transparent"}`}
                  aria-hidden
                />
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setWeekOffset(weekOffset + 1)}
          disabled={weekOffset >= 52}
          aria-label="Next week"
          className="rounded-lg p-1.5 text-plum/50 hover:bg-lilac-soft disabled:opacity-30"
        >
          <ChevronRight size={16} aria-hidden />
        </button>
      </div>

      {selectedDay && (
        <button type="button" onClick={() => setSelectedDay(null)} className="mb-3 text-xs text-berry">
          show all upcoming
        </button>
      )}

      {shown.length > 0 ? (
        <div className="flex flex-col gap-3">{shown.map(renderEvent)}</div>
      ) : (
        <div className="card flex items-center gap-4 px-5 py-6">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-lilac text-plum">
            <CalendarDays size={20} aria-hidden />
          </span>
          <div>
            <p className="font-display font-bold">{selectedDay ? "nothing planned that day" : "no movie nights planned"}</p>
            <p className="text-sm text-plum/60">
              {canManage ? "plan one with the button above." : "the owner or an admin can plan one."}
            </p>
          </div>
        </div>
      )}
    </>
  );
}

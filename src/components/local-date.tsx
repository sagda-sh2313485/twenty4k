"use client";

import { useIsClient } from "@/lib/use-is-client";

const fmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

// A date shown in the viewer's own time zone, e.g. "dec 28"
export function LocalDate({ iso }: { iso: string }) {
  const isClient = useIsClient();
  return <time dateTime={iso}>{isClient ? fmt.format(new Date(iso)).toLowerCase() : ""}</time>;
}

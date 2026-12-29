"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};

// false while the page is built on the server, true once it's running in the browser.
// Use it to wait before showing anything that depends on the viewer's time zone.
export function useIsClient(): boolean {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}

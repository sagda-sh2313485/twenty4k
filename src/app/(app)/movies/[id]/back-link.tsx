"use client";

import { useRouter } from "next/navigation";

// Goes back to wherever you came from (watchlist, a group, search).
// If you opened the movie directly, it goes to your watchlist instead.
export function BackLink() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => (window.history.length > 1 ? router.back() : router.push("/watchlist"))}
      className="text-xs text-plum/50 hover:text-plum"
    >
      ← back
    </button>
  );
}

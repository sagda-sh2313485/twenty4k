"use client";

import { useState } from "react";

// "film fanatics & 2 more" -> tap to see every group
export function GroupLabel({ groups }: { groups: string[] }) {
  const [open, setOpen] = useState(false);
  if (groups.length <= 1 || open) return <span>{groups.join(", ")}</span>;
  const rest = groups.length - 1;
  return (
    <span>
      {groups[0]}{" "}
      <button
        type="button"
        onClick={() => setOpen(true)}
        title={groups.join(", ")}
        aria-label={`Also in ${groups.slice(1).join(", ")}`}
        className="font-medium text-plum-light hover:underline"
      >
        &amp; {rest} more
      </button>
    </span>
  );
}

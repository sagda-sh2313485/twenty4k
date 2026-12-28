"use client";

import { useActionState } from "react";
import { Plus } from "lucide-react";
import { createGroup } from "./actions";

export function CreateGroupForm() {
  const [state, action, pending] = useActionState(createGroup, undefined);

  return (
    <form action={action} className="card flex flex-col gap-2 p-4 sm:flex-row sm:items-center">
      <label htmlFor="group-name" className="sr-only">
        New group name
      </label>
      <input
        id="group-name"
        name="name"
        defaultValue={state?.name}
        placeholder="name a new group, e.g. film fanatics"
        maxLength={40}
        required
        className="min-w-0 flex-1 rounded-xl border border-plum/10 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-plum-light"
      />
      <button type="submit" disabled={pending} className="btn-pill-accent">
        <Plus size={15} aria-hidden />
        {pending ? "creating…" : "create group"}
      </button>
      {state?.error && (
        <p role="alert" className="text-xs text-berry sm:basis-full">
          {state.error}
        </p>
      )}
    </form>
  );
}

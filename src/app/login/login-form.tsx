"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { login, register } from "./actions";

type Mode = "login" | "register";

export function LoginScreen({ callbackUrl }: { callbackUrl: string }) {
  const [mode, setMode] = useState<Mode>("login");

  return (
    <main className="flex min-h-screen">
      {/* Left: gradient hero (hidden on small screens) */}
      <section className="hidden flex-1 flex-col justify-center gap-4 bg-plum-gradient p-12 lg:flex">
        <div className="flex gap-3">
          <div className="poster-tile w-20 bg-berry-gradient" />
          <div className="poster-tile mt-5 w-20 bg-emerald-tile-gradient" />
          <div className="poster-tile w-20 bg-ocean-gradient" />
        </div>
        <h2 className="mt-4 text-3xl font-bold text-white">cozy nights, planned together</h2>
        <p className="max-w-sm text-sm text-lilac">
          build watchlists, plan movie nights, and keep notes with your favorite people
        </p>
      </section>

      {/* Right: the form */}
      <section className="flex flex-1 items-center justify-center p-8">
        <div className="w-full max-w-xs">
          <h1 className="text-3xl font-bold">twenty4k</h1>
          <p className="mb-6 text-sm text-plum/60">
            {mode === "login" ? "welcome back" : "make your account"}
          </p>

          {/* Log in / register switch */}
          <div className="mb-5 flex rounded-full border border-plum/10 bg-white p-1" role="tablist">
            <TabButton active={mode === "login"} onClick={() => setMode("login")}>
              log in
            </TabButton>
            <TabButton active={mode === "register"} onClick={() => setMode("register")}>
              register
            </TabButton>
          </div>

          {/* key= resets the form and its error when you switch tabs */}
          {mode === "login" ? (
            <LoginForm key="login" callbackUrl={callbackUrl} />
          ) : (
            <RegisterForm key="register" callbackUrl={callbackUrl} />
          )}

          <Link href="/credits" className="mt-8 block text-center text-xs text-plum/50 hover:text-plum">
            credits
          </Link>
        </div>
      </section>
    </main>
  );
}

function LoginForm({ callbackUrl }: { callbackUrl: string }) {
  const [state, action, pending] = useActionState(login, undefined);

  return (
    <form action={action} className="flex flex-col gap-3">
      {/* Where to go after logging in, e.g. back to an invite link */}
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      <Field
        name="identifier"
        label="email or username"
        autoComplete="username"
        defaultValue={state?.values?.identifier}
      />
      <Field name="password" label="password" type="password" autoComplete="current-password" />
      <ErrorMessage message={state?.error} />
      <button type="submit" disabled={pending} className="btn-pill-primary mt-2 w-full py-2.5">
        {pending ? "logging in…" : "log in"}
      </button>
    </form>
  );
}

function RegisterForm({ callbackUrl }: { callbackUrl: string }) {
  const [state, action, pending] = useActionState(register, undefined);

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      <Field
        name="username"
        label="username"
        autoComplete="username"
        defaultValue={state?.values?.username}
      />
      <Field
        name="email"
        label="email"
        type="email"
        autoComplete="email"
        defaultValue={state?.values?.email}
      />
      <Field name="password" label="password (8+ characters)" type="password" autoComplete="new-password" />
      <ErrorMessage message={state?.error} />
      <button type="submit" disabled={pending} className="btn-pill-primary mt-2 w-full py-2.5">
        {pending ? "creating account…" : "create account"}
      </button>
    </form>
  );
}

function Field({
  name,
  label,
  type = "text",
  autoComplete,
  defaultValue,
}: {
  name: string;
  label: string;
  type?: string;
  autoComplete?: string;
  defaultValue?: string;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs text-plum/60">{label}</span>
      <input
        name={name}
        type={type}
        autoComplete={autoComplete}
        defaultValue={defaultValue}
        required
        className="rounded-xl border border-plum/10 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-plum-light"
      />
    </label>
  );
}

function ErrorMessage({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-xl bg-berry/10 px-3 py-2 text-xs text-berry">
      {message}
    </p>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`flex-1 rounded-full py-1.5 text-xs transition ${
        active ? "bg-plum font-medium text-lilac" : "text-plum/60"
      }`}
    >
      {children}
    </button>
  );
}

import { auth, signOut } from "@/auth";

// Temporary home page for Phase 1: proves you're logged in.
// The real dashboard replaces this in Phase 6.
export default async function Home() {
  const session = await auth();

  return (
    <main className="mx-auto max-w-3xl p-10">
      <h1 className="text-4xl font-bold">welcome, {session?.user?.name}</h1>
      <p className="mt-1 text-sm text-plum/60">you&apos;re logged in as {session?.user?.email}</p>

      <form
        className="mt-8"
        action={async () => {
          "use server";
          await signOut({ redirectTo: "/login" });
        }}
      >
        <button type="submit" className="btn-pill-accent">
          log out
        </button>
      </form>
    </main>
  );
}

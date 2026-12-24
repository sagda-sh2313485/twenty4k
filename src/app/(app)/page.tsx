import Link from "next/link";
import { auth } from "@/auth";

// Temporary home page. The real dashboard replaces this in Phase 6.
export default async function Home() {
  const session = await auth();

  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl font-bold">welcome back, {session?.user?.name}</h1>
      <p className="mt-1 text-sm text-plum/60">the full dashboard arrives in phase 6</p>
      <Link href="/watchlist" className="btn-pill-primary mt-6">
        open your watchlist
      </Link>
    </div>
  );
}

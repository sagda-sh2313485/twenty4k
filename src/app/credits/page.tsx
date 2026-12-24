import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = { title: "Credits · Twenty4K" };

// TMDb requires this attribution. Keep the notice text exactly as written,
// keep their logo less prominent than ours, and don't recolor, stretch or rotate it.
export default function CreditsPage() {
  return (
    <main className="mx-auto max-w-lg px-6 py-16">
      <Link href="/" className="text-xs text-plum/50 hover:text-plum">
        ← back
      </Link>

      <p className="mt-12 text-[11px] font-medium tracking-[0.2em] text-plum/40 uppercase">Credits</p>
      <h1 className="mt-2 font-body text-2xl font-semibold tracking-tight">Data &amp; attribution</h1>

      <section className="mt-10 border-t border-plum/10 pt-8">
        <a
          href="https://www.themoviedb.org"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="The Movie Database (TMDB)"
          className="inline-block"
        >
          {/* Approved logo from TMDb's "Logos & Attribution" page, saved as public/tmdb-logo.svg */}
          <Image src="/tmdb-logo.svg" alt="TMDB logo" width={120} height={16} unoptimized className="h-4 w-auto" />
        </a>
        <p className="mt-5 text-sm leading-relaxed text-plum/80">
          This product uses the TMDB API but is not endorsed or certified by TMDB.
        </p>
        <p className="mt-2 text-xs leading-relaxed text-plum/50">
          Movie titles, release years and posters are provided by The Movie Database.
        </p>
      </section>
    </main>
  );
}

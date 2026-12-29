import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LocalDate } from "@/components/local-date";
import { Y2kWindow } from "@/components/y2k-window";
import { fallbackGradient, posterUrl } from "@/lib/posters";
import { prisma } from "@/lib/prisma";
import { getGroupReviews, getMyGroups } from "@/lib/reviews";
import { requireUserId } from "@/lib/session";
import { getMovieDetails } from "@/lib/tmdb";
import { BackLink } from "./back-link";
import { GroupNotes } from "./group-notes";
import { WatchlistControl } from "./watchlist-control";
import { YourTake } from "./your-take";

type Props = { params: Promise<{ id: string }> };

function parseId(raw: string): number | null {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = parseId((await params).id);
  const movie = id ? await getMovieDetails(id).catch(() => null) : null;
  return { title: movie ? `${movie.title} · Twenty4K` : "Movie · Twenty4K" };
}

export default async function MoviePage({ params }: Props) {
  const userId = await requireUserId();
  const id = parseId((await params).id);
  if (!id) notFound();

  let movie;
  try {
    movie = await getMovieDetails(id);
  } catch {
    return (
      <div className="card mx-auto mt-8 max-w-sm px-6 py-10 text-center">
        <p className="font-display text-lg font-bold">TMDb isn&apos;t responding</p>
        <p className="mt-1 text-sm text-plum/60">movie details come from TMDb. try again in a moment.</p>
      </div>
    );
  }
  if (!movie) notFound();

  const myGroups = await getMyGroups(userId);
  const [myReview, item, groupReviews] = await Promise.all([
    prisma.review.findUnique({
      where: { userId_movieId: { userId, movieId: id } },
      include: { shares: { select: { groupId: true } } },
    }),
    prisma.watchlistItem.findUnique({
      where: { userId_movieId: { userId, movieId: id } },
      select: { id: true, watched: true },
    }),
    getGroupReviews(id, userId, myGroups),
  ]);

  const poster = posterUrl(movie.posterPath, "w500");
  const backdrop = movie.backdropPath ? `https://image.tmdb.org/t/p/w1280${movie.backdropPath}` : null;
  const facts = [
    movie.releaseYear,
    movie.runtime ? `${Math.floor(movie.runtime / 60)}h ${movie.runtime % 60}m` : null,
    movie.genres.slice(0, 3).join(", ").toLowerCase() || null,
  ].filter(Boolean);

  return (
    <div className="max-w-5xl">
      <BackLink />

      {/* Header: faded backdrop, poster, title */}
      <section className="relative mt-3 overflow-hidden rounded-2xl">
        {backdrop && (
          <>
            <Image src={backdrop} alt="" fill unoptimized priority sizes="100vw" className="object-cover opacity-25" />
            <div className="absolute inset-0 bg-linear-to-t from-[#faf8ff] via-[#faf8ff]/80 to-transparent" />
          </>
        )}
        <div className="relative flex flex-col gap-6 p-5 sm:flex-row sm:p-6">
          <div
            className={`relative aspect-[2/3] w-40 shrink-0 overflow-hidden rounded-2xl shadow-glossy shadow-lg sm:w-52 ${
              poster ? "bg-lilac" : fallbackGradient(movie.id)
            }`}
          >
            {poster && (
              <Image src={poster} alt={`Poster for ${movie.title}`} fill unoptimized priority sizes="208px" className="object-cover" />
            )}
          </div>

          <div className="min-w-0 flex-1 sm:pt-4">
            <h1 className="text-3xl font-bold">{movie.title}</h1>
            {facts.length > 0 && <p className="mt-1 text-sm text-plum/60">{facts.join(" · ")}</p>}
            {movie.tagline && <p className="mt-3 text-sm text-plum/70 italic">{movie.tagline}</p>}
            {movie.overview && <p className="mt-3 max-w-2xl text-sm leading-relaxed text-plum/80">{movie.overview}</p>}
            <div className="mt-5">
              <WatchlistControl tmdbId={id} item={item} />
            </div>
          </div>
        </div>
      </section>

      <div className="mt-8 grid items-start gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Y2kWindow
          title="your take"
          aside={myReview ? <>entry · <LocalDate iso={myReview.updatedAt.toISOString()} /></> : "new entry"}
        >
          <YourTake
            tmdbId={id}
            watched={item?.watched ?? false}
            initialRating={myReview?.rating ?? null}
            initialNote={myReview?.note ?? ""}
            initialVisibility={myReview?.visibility ?? "PRIVATE"}
            initialGroupIds={myReview?.shares.map((s) => s.groupId) ?? []}
            groups={myGroups}
          />
        </Y2kWindow>

        <Y2kWindow title="from your groups" aside={groupReviews.length > 0 ? `${groupReviews.length}` : undefined}>
          <GroupNotes notes={groupReviews} />
        </Y2kWindow>
      </div>

      <p className="mt-10 text-[11px] text-plum/40">
        movie details and images from TMDB ·{" "}
        <Link href="/credits" className="underline hover:text-plum">
          credits
        </Link>
      </p>
    </div>
  );
}

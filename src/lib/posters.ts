// Builds a TMDb image URL. Safe to use anywhere: image URLs aren't secret.
// Sizes TMDb serves for posters: w92, w154, w185, w342, w500, w780, original.
export type PosterSize = "w92" | "w185" | "w342" | "w500";

export function posterUrl(path: string | null, size: PosterSize): string | null {
  return path ? `https://image.tmdb.org/t/p/${size}${path}` : null;
}

// The four poster gradients, used when a movie has no poster image
const FALLBACKS = [
  "bg-plum-gradient",
  "bg-berry-gradient",
  "bg-emerald-tile-gradient",
  "bg-ocean-gradient",
] as const;

export function fallbackGradient(movieId: number): string {
  return FALLBACKS[movieId % FALLBACKS.length];
}

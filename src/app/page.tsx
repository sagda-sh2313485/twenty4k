// Temporary Phase 0 check: shows the design system is wired up.
// We replace this with the real dashboard later.
export default function Home() {
  return (
    <main className="mx-auto max-w-3xl p-10">
      <h1 className="text-4xl font-bold">twenty4k</h1>
      <p className="mt-1 text-sm text-plum/60">watchlists &amp; movie nights, together</p>

      <div className="mt-8 flex gap-3">
        <button className="btn-pill-primary">rsvp</button>
        <button className="btn-pill-accent">+ add movie</button>
      </div>

      <div className="mt-6 flex gap-2">
        <span className="pill-tab-active">all</span>
        <span className="pill-tab">unwatched</span>
        <span className="pill-tab">watched</span>
      </div>

      <div className="mt-8 grid max-w-md grid-cols-4 gap-3">
        <div className="poster-tile bg-plum-gradient" />
        <div className="poster-tile bg-berry-gradient" />
        <div className="poster-tile bg-emerald-tile-gradient" />
        <div className="poster-tile bg-ocean-gradient" />
      </div>

      <div className="card mt-8 flex items-center gap-4 p-4">
        <div className="avatar-circle size-10 bg-gold-btn" />
        <div>
          <p className="font-display text-lg font-bold">spirited away</p>
          <p className="text-xs text-plum/60">fri 8:00 pm · 4 going</p>
        </div>
      </div>
    </main>
  );
}
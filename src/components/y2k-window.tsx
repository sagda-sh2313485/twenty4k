// A card with a glossy lilac-to-mint title bar, like an early-2000s app window
export function Y2kWindow({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: React.ReactNode; // small text on the right of the title bar
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-plum/10 bg-white">
      <header className="flex items-center gap-2 bg-nav-bg px-4 py-2.5 shadow-[inset_0_-1px_0_rgb(59_42_92/0.08),inset_0_1px_0_rgb(255_255_255/0.8)]">
        <h2 className="font-display text-base font-bold">{title}</h2>
        {aside && <div className="ml-auto text-[11px] text-plum/50">{aside}</div>}
      </header>
      <div className="p-4">{children}</div>
    </section>
  );
}

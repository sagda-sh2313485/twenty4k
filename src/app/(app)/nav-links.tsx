"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark, House, Users } from "lucide-react";

const LINKS: { href: string; label: string; icon: typeof House; soon?: boolean }[] = [
  { href: "/", label: "dashboard", icon: House },
  { href: "/watchlist", label: "watchlist", icon: Bookmark },
  { href: "/groups", label: "groups", icon: Users },
];

export function NavLinks() {
  const pathname = usePathname();

  return (
    <nav className="flex gap-1 md:flex-col">
      {LINKS.map(({ href, label, icon: Icon, soon }) => {
        if (soon) {
          return (
            <span key={href} className="nav-item cursor-default text-plum/40" title="Coming soon">
              <Icon size={16} aria-hidden />
              <span className="hidden md:inline">{label}</span>
              <span className="hidden rounded-full bg-white/60 px-1.5 text-[10px] md:inline">soon</span>
            </span>
          );
        }
        const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={active ? "nav-item-active" : "nav-item"}
            aria-current={active ? "page" : undefined}
          >
            <Icon size={16} aria-hidden />
            <span className="hidden sm:inline">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

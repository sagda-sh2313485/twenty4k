import Link from "next/link";
import { LogOut } from "lucide-react";
import { signOut } from "@/auth";
import { NavLinks } from "./nav-links";

// Every page inside the (app) folder gets this sidebar.
// The (app) folder name is in brackets, so it doesn't appear in URLs.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  async function logOut() {
    "use server";
    await signOut({ redirectTo: "/login" });
  }

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      {/* Sidebar on desktop, top bar on phones */}
      <aside className="flex shrink-0 items-center gap-4 bg-nav-bg px-4 py-3 md:w-48 md:flex-col md:items-stretch md:gap-0 md:px-3.5 md:py-5">
        <Link href="/" className="font-display text-lg font-bold md:mb-6 md:px-3">
          twenty4k
        </Link>

        <NavLinks />

        <div className="ml-auto flex items-center gap-1 md:mt-auto md:ml-0 md:flex-col md:items-stretch">
          <Link href="/credits" className="nav-item text-xs text-plum/60">
            credits
          </Link>
          <form action={logOut}>
            <button type="submit" className="nav-item w-full text-plum/60" aria-label="Log out">
              <LogOut size={16} aria-hidden />
              <span className="hidden md:inline">log out</span>
            </button>
          </form>
        </div>
      </aside>

      <main className="flex-1 px-5 py-6 md:px-8">{children}</main>
    </div>
  );
}

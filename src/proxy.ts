// Next.js 16 renamed middleware.ts to proxy.ts.
// This runs before every matching page and sends logged-out visitors to /login.
export { auth as proxy } from "@/auth";

export const config = {
  // Protect everything except the login and credits pages, Auth.js's own routes,
  // Next.js's static files, and images in /public (like the TMDB logo).
  matcher: ["/((?!login|credits|api/auth|_next/static|_next/image|favicon.ico|.*\\.svg$).*)"],
};

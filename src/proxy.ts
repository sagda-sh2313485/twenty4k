// Next.js 16 renamed middleware.ts to proxy.ts.
// This runs before every matching page and sends logged-out visitors to /login.
export { auth as proxy } from "@/auth";

export const config = {
  // Protect everything except the login page, Auth.js's own routes,
  // and Next.js's static files.
  matcher: ["/((?!login|api/auth|_next/static|_next/image|favicon.ico).*)"],
};

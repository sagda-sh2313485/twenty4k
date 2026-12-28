// After logging in, we send people back to the page they came from
// (for example an invite link). Only allow paths on this site, so a
// crafted link like "/login?callbackUrl=https://evil.example" can't
// bounce someone to another website.
export function safeRedirectPath(value: unknown, fallback = "/"): string {
  if (typeof value !== "string" || value.length === 0) return fallback;

  // Auth.js sometimes gives a full URL for this same site; keep just the path
  let path = value;
  if (/^https?:\/\//i.test(value)) {
    try {
      const url = new URL(value);
      path = url.pathname + url.search;
    } catch {
      return fallback;
    }
  }

  // Must start with one "/", not "//" or "/\" (browsers treat those as other sites)
  if (!path.startsWith("/") || path.startsWith("//") || path.startsWith("/\\")) return fallback;
  if (path.startsWith("/login")) return fallback; // don't loop back to the login page
  return path;
}

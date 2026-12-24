import "server-only";
import { redirect } from "next/navigation";
import { auth } from "@/auth";

// Use at the top of every page and server action that needs a logged-in user.
// Always take the user's id from here, never from the browser.
export async function requireUserId(): Promise<string> {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) redirect("/login");
  return id;
}

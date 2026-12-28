import { safeRedirectPath } from "@/lib/safe-redirect";
import { LoginScreen } from "./login-form";

type Props = { searchParams: Promise<{ callbackUrl?: string }> };

// Reads where you were headed (for example an invite link) and passes it to the form
export default async function LoginPage({ searchParams }: Props) {
  const { callbackUrl } = await searchParams;
  return <LoginScreen callbackUrl={safeRedirectPath(callbackUrl)} />;
}

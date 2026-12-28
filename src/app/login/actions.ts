"use server";

import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { signIn } from "@/auth";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { registerSchema } from "@/lib/validation";

// What the forms get back after a failed attempt.
// `values` refills the fields so you don't retype them. Passwords are never sent back.
export type FormState =
  | {
      error?: string;
      values?: { identifier?: string; username?: string; email?: string };
    }
  | undefined;

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const identifier = String(formData.get("identifier") ?? "");
  const redirectTo = safeRedirectPath(formData.get("callbackUrl"));

  try {
    await signIn("credentials", {
      identifier,
      password: formData.get("password"),
      redirectTo,
    });
  } catch (error) {
    // Wrong password, unknown user, empty fields...
    if (error instanceof AuthError) {
      return {
        error: "That email/username and password don't match.",
        values: { identifier },
      };
    }
    // A successful login "throws" a redirect. Let it through.
    throw error;
  }
}

export async function register(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = {
    username: String(formData.get("username") ?? ""),
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  };
  const values = { username: raw.username, email: raw.email };

  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check your details.", values };
  }

  const { username, email, password } = parsed.data;

  // Check 1: friendly message if the email or username is already used
  const taken = await prisma.user.findFirst({
    where: { OR: [{ email }, { username }] },
  });
  if (taken) {
    return {
      error: taken.email === email ? "That email already has an account." : "That username is taken.",
      values,
    };
  }

  const passwordHash = await bcrypt.hash(password, 12);

  try {
    await prisma.user.create({ data: { username, email, passwordHash } });
  } catch (error) {
    // Check 2: the database's @unique rule. Catches two people
    // grabbing the same name at the exact same moment.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: "That username or email was just taken. Try another.", values };
    }
    throw error;
  }

  // Log them straight in after signing up
  try {
    await signIn("credentials", {
      identifier: email,
      password,
      redirectTo: safeRedirectPath(formData.get("callbackUrl")),
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Account created, but logging in failed. Try logging in." };
    }
    throw error;
  }
}

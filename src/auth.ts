import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validation";

export const { handlers, signIn, signOut, auth } = NextAuth({
  // Email + password logins keep the session in a signed cookie (JWT)
  session: { strategy: "jwt" },
  // Send logged-out visitors to our own styled page
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: {
        identifier: {},
        password: {},
      },
      authorize: async (credentials) => {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const { identifier, password } = parsed.data;
        const user = await prisma.user.findFirst({
          where: { OR: [{ email: identifier }, { username: identifier }] },
        });
        if (!user) return null;

        const passwordMatches = await bcrypt.compare(password, user.passwordHash);
        if (!passwordMatches) return null;

        // This becomes the logged-in user. Never include passwordHash here.
        return { id: user.id, name: user.username, email: user.email };
      },
    }),
  ],
  callbacks: {
    // Put the user's id into the session cookie at login...
    jwt({ token, user }) {
      if (user?.id) token.id = user.id;
      return token;
    },
    // ...and expose it as session.user.id on every page
    session({ session, token }) {
      if (typeof token.id === "string") session.user.id = token.id;
      return session;
    },
    // Used by proxy.ts: only logged-in users get past
    authorized({ auth }) {
      return !!auth?.user;
    },
  },
});

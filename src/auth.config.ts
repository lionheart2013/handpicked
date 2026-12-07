import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";
import Facebook from "next-auth/providers/facebook";

export default {
  pages: { signIn: "/login" },
  session: { strategy: "jwt" }, // required for the Credentials provider
  providers: [Google, Facebook], // credentials provider is added in auth.ts (needs Node)
  callbacks: {
    session({ session, token }) {
      session.user.id = token.id as string;
      session.user.role = (token.role as "CANDIDATE" | "EMPLOYER" | null | undefined) ?? null;
      return session;
    },
  },
} satisfies NextAuthConfig;

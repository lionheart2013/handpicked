import type { DefaultSession } from "next-auth";

type AppRole = "CANDIDATE" | "EMPLOYER";

declare module "next-auth" {
  interface User {
    role?: AppRole | null;
  }
  interface Session {
    user: { id: string; role: AppRole | null } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: AppRole | null;
  }
}

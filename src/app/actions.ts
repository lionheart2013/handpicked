"use server";

import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { auth, signIn, signOut, unstable_update } from "@/auth";
import { prisma } from "@/lib/prisma";
import { dashboardFor, loginSchema, onboardingSchema, signUpSchema } from "@/lib/validators";

export type FormState = { error?: string } | undefined;

export async function signUpAction(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = signUpSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { name, email, password, role, companyName } = parsed.data;

  if (await prisma.user.findUnique({ where: { email } })) {
    return { error: "An account with this email already exists. Log in instead." };
  }

  await prisma.user.create({
    data: {
      name,
      email,
      role,
      passwordHash: await bcrypt.hash(password, 12),
      ...(role === "CANDIDATE"
        ? { candidateProfile: { create: {} } }
        : { employerProfile: { create: { companyName: companyName! } } }),
    },
  });

  // Signs in and redirects (signIn throws a redirect on success)
  await signIn("credentials", { email, password, redirectTo: dashboardFor(role) });
}

export async function loginAction(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Enter your email and password" };
  try {
    await signIn("credentials", {
      ...parsed.data,
      redirectTo: (formData.get("callbackUrl") as string) || "/onboarding/role",
    });
  } catch (e) {
    if (e instanceof AuthError) return { error: "Incorrect email or password" };
    throw e; // let the redirect through
  }
}

export async function oauthAction(provider: "google" | "facebook") {
  await signIn(provider, { redirectTo: "/onboarding/role" });
}

// Runs after a Google/Facebook first login
export async function chooseRoleAction(_: FormState, formData: FormData): Promise<FormState> {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role) redirect(dashboardFor(session.user.role));

  const parsed = onboardingSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Choose how you will use handpicked" };
  const { role, companyName } = parsed.data;
  if (role === "EMPLOYER" && (!companyName || companyName.length < 2)) {
    return { error: "Enter your company name" };
  }

  await prisma.user.update({
    where: { id: session.user.id },
    data: {
      role,
      ...(role === "CANDIDATE"
        ? { candidateProfile: { create: {} } }
        : { employerProfile: { create: { companyName: companyName! } } }),
    },
  });

  await unstable_update({ user: { role } }); // refresh the JWT so middleware sees the role
  redirect(dashboardFor(role));
}

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}

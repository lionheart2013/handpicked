import { z } from "zod";

export const roleSchema = z.enum(["CANDIDATE", "EMPLOYER"]);

export const signUpSchema = z
  .object({
    name: z.string().trim().min(2, "Enter your name"),
    email: z.string().trim().toLowerCase().email("Enter a valid email"),
    password: z.string().min(8, "Use at least 8 characters"),
    role: roleSchema,
    companyName: z.string().trim().optional(),
  })
  .refine((d) => d.role !== "EMPLOYER" || (d.companyName && d.companyName.length > 1), {
    path: ["companyName"],
    message: "Enter your company name",
  });

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

export const onboardingSchema = z.object({
  role: roleSchema,
  companyName: z.string().trim().optional(),
});

export const dashboardFor = (role?: string | null) =>
  role === "EMPLOYER" ? "/employer/dashboard" : role === "CANDIDATE" ? "/candidate/dashboard" : "/onboarding/role";

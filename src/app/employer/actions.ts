"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { searchFields } from "@/lib/job-search";
import { jobSpecSchema, mergeSpec, missingFields, type JobSpec } from "@/lib/job-spec";

async function requireEmployer() {
  const session = await auth();
  if (session?.user?.role !== "EMPLOYER") redirect("/login");
  const profile = await prisma.employerProfile.findUnique({ where: { userId: session.user.id } });
  if (!profile) redirect("/onboarding/role");
  return profile;
}

async function ownDraft(jobId: string) {
  const profile = await requireEmployer();
  const job = await prisma.job.findFirst({ where: { id: jobId, employerId: profile.id, status: "DRAFT" } });
  if (!job) throw new Error("Draft not found");
  return job;
}

export async function createJobAction() {
  const profile = await requireEmployer();
  const job = await prisma.job.create({ data: { employerId: profile.id } });
  redirect(`/employer/jobs/${job.id}`);
}

// Manual edits from the preview panel. The assistant sees them on its next turn.
export async function saveSpecAction(jobId: string, input: unknown) {
  await ownDraft(jobId);
  const parsed = jobSpecSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid details" };
  const spec: JobSpec = mergeSpec({}, parsed.data);
  const job = await prisma.job.update({
    where: { id: jobId },
    data: { spec: spec as Prisma.InputJsonValue, ...searchFields(spec), version: { increment: 1 } },
  });
  return { version: job.version, spec };
}

export async function approveRubricAction(jobId: string) {
  const job = await ownDraft(jobId);
  if (!job.rubric) return { error: "Generate a rubric first" };
  await prisma.job.update({ where: { id: jobId }, data: { rubricApproved: true } });
  return { ok: true };
}

// Publishing is human-only and re-validated here, never trusted from the client.
export async function publishJobAction(jobId: string) {
  const job = await ownDraft(jobId);
  if (missingFields(job.spec as unknown as JobSpec).length || !job.rubric || !job.rubricApproved) {
    throw new Error("Complete the details and approve the rubric before publishing");
  }
  await prisma.job.update({ where: { id: jobId }, data: { status: "PUBLISHED", publishedAt: new Date(), ...searchFields(job.spec as unknown as JobSpec) } });
  redirect(`/employer/jobs/${jobId}`); // lands on the share page
}

// Close a published job (stops applications) or reopen it. Drafts are not affected.
export async function setJobStatusAction(jobId: string, status: "PUBLISHED" | "CLOSED") {
  if (status !== "PUBLISHED" && status !== "CLOSED") throw new Error("Invalid status");
  const profile = await requireEmployer();
  const job = await prisma.job.findFirst({
    where: { id: jobId, employerId: profile.id, status: { in: ["PUBLISHED", "CLOSED"] } },
  });
  if (!job) throw new Error("Job not found");
  await prisma.job.update({ where: { id: jobId }, data: { status, ...searchFields(job.spec as unknown as JobSpec) } });
  revalidatePath(`/employer/jobs/${jobId}`);
  revalidatePath(`/jobs/${jobId}`);
  revalidatePath("/employer/dashboard");
}

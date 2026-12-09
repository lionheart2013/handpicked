import { convertToModelMessages, stepCountIs, streamText, type UIMessage } from "ai";
import type { Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { MODEL_ID, PROMPT_VERSION, aiConfigError, model } from "@/lib/ai";
import { buildTools } from "@/lib/job-agent";
import { assistantSystem } from "@/lib/prompts";
import type { JobSpec } from "@/lib/job-spec";

export const maxDuration = 60;

export async function POST(req: Request) {
  const session = await auth();
  if (session?.user?.role !== "EMPLOYER") return new Response("Unauthorized", { status: 401 });
  const configError = aiConfigError();
  if (configError) return new Response(configError, { status: 503 });

  const { messages, jobId } = (await req.json()) as { messages: UIMessage[]; jobId: string };
  const job = await prisma.job.findFirst({
    where: { id: jobId, status: "DRAFT", employer: { userId: session.user.id } },
    include: { employer: true },
  });
  if (!job) return new Response("Not found", { status: 404 });

  const result = streamText({
    model: model(),
    system: assistantSystem({
      company: job.employer.companyName,
      spec: job.spec as unknown as JobSpec,
      rubric: !job.rubric ? "none" : job.rubricApproved ? "approved" : "pending",
    }),
    messages: await convertToModelMessages(messages),
    tools: buildTools(job.id),
    stopWhen: stepCountIs(8), // hard cap on the agent loop
    onFinish: async ({ steps, usage }) => {
      await prisma.aiRun.create({
        data: {
          jobId: job.id,
          kind: "job_assistant_turn",
          model: MODEL_ID,
          promptVersion: PROMPT_VERSION,
          toolCalls: steps.flatMap((s) => s.toolCalls.map((c) => ({ name: c.toolName, input: c.input }))) as Prisma.InputJsonValue,
          usage: usage as unknown as Prisma.InputJsonValue,
        },
      });
    },
  });

  return result.toUIMessageStreamResponse({
    originalMessages: messages,
    onFinish: async ({ messages: all }) => {
      await prisma.job.update({ where: { id: job.id }, data: { messages: all as unknown as Prisma.InputJsonValue } });
    },
    onError: (e) => {
      console.error("chat error", e);
      return "The assistant hit an error. Check the app logs and your API key.";
    },
  });
}

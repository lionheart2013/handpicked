import { generateObject, tool } from "ai";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { model } from "./ai";
import { RUBRIC_SYSTEM } from "./prompts";
import { checkInclusiveLanguage } from "./inclusive-language";
import { searchFields } from "./job-search";
import { jobSpecSchema, mergeSpec, missingFields, normalizeWeights, rubricSchema, type JobSpec } from "./job-spec";

const json = (v: unknown) => v as Prisma.InputJsonValue;

// Tools are narrow and typed. None of them can publish; that is a human-only server action.
export function buildTools(jobId: string) {
  const load = async () => {
    const job = await prisma.job.findUniqueOrThrow({ where: { id: jobId } });
    return { job, spec: job.spec as unknown as JobSpec };
  };

  return {
    update_job_spec: tool({
      description:
        "Save job details learned from the employer into the draft. Send only the fields that changed. Arrays replace the whole list, so include existing items you want to keep.",
      inputSchema: z.object({ patch: jobSpecSchema }),
      execute: async ({ patch }) => {
        const { spec: current } = await load();
        const spec = mergeSpec(current, patch);
        const job = await prisma.job.update({
          where: { id: jobId },
          data: { spec: json(spec), ...searchFields(spec), version: { increment: 1 } },
        });
        return { version: job.version, spec, missing: missingFields(spec) };
      },
    }),

    check_inclusive_language: tool({
      description: "Scan the saved draft for biased or exclusionary wording. Returns flagged terms with suggested fixes.",
      inputSchema: z.object({}),
      execute: async () => checkInclusiveLanguage((await load()).spec),
    }),

    generate_rubric: tool({
      description:
        "Generate (or regenerate) the scoring rubric from the saved spec. Requires all required fields. Optional guidance adjusts emphasis, e.g. 'weight system design more heavily'. The employer must approve the result.",
      inputSchema: z.object({ guidance: z.string().optional() }),
      execute: async ({ guidance }) => {
        const { spec } = await load();
        const missing = missingFields(spec);
        if (missing.length) return { error: "Spec is incomplete", missing };

        const { object } = await generateObject({
          model: model(),
          schema: rubricSchema,
          system: RUBRIC_SYSTEM,
          prompt: `Job spec:\n${JSON.stringify(spec, null, 2)}\n\nEmployer guidance: ${guidance?.trim() || "none"}`,
        });
        const rubric = normalizeWeights(object); // weights forced to sum to 100 in code
        const job = await prisma.job.update({
          where: { id: jobId },
          data: { rubric: json(rubric), rubricApproved: false, version: { increment: 1 } },
        });
        return { version: job.version, rubric };
      },
    }),
  };
}

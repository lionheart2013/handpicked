# HandPicked

AI-assisted matching for freelance projects. Describe the work, get a handpicked shortlist.

Clients describe the specialist they need in a chat instead of filling in a form. An AI assistant turns that into a clear project post and a weighted scoring rubric, which the client approves. Freelancers apply with a CV, a short video and a cover letter, and a person makes the final decision.

---
**Stack:** Next.js 15 (App Router) · TypeScript · PostgreSQL + Prisma · Auth.js · Vercel AI SDK · Docker

The only thing you need on your machine is **Docker** (Compose v2.24+). No Node, npm, Postgres or Prisma on the host.

## Quick start

```bash
cp .env.example .env            # Windows CMD: copy .env.example .env
docker compose up --build
```

Open http://localhost:3000. First boot takes a few minutes: it installs dependencies into a Docker volume, creates the database schema, then starts Next.js with hot reload. Edit files on the host as usual.

Email signup works with no configuration. To use the AI assistant, pick a free LLM (see [Free LLM options](#free-llm-options)) and set it in `.env`, then run `docker compose up -d --force-recreate app`. For Google/Facebook login, add their keys to `.env` the same way.

If you ran an older version with a different database name, reset the volumes once: `docker compose down -v`.

## Check that it works

1. `docker compose ps`: `db` is healthy and `app` is running.
2. Tables exist: `docker compose exec db psql -U handpicked -d handpicked -c "\dt"` lists User, Account, VerificationToken, CandidateProfile, EmployerProfile, Job, AiRun.
3. `docker compose exec app npm run typecheck` prints no errors.
4. Sign up as an **Employer** (email + company name). You land on `/employer/dashboard`.
5. In a private window, sign up as a **Candidate**. You land on `/candidate/dashboard`, and opening `/employer/dashboard` there redirects you back.
6. As the employer, click **New job with AI assistant** and send: "I need a senior backend engineer, Node and Postgres, $50/hr." The preview on the right fills in while the assistant asks follow-ups, and chips such as "Updated job details" appear in the chat.
7. Mention "young, energetic rockstar": the assistant flags and rewrites it ("Checked wording").
8. Click **Edit details**, change the title, save, then keep chatting. The assistant uses your edit.
9. Fill in the required details. A **Scoring rubric** card appears with weights totaling 100%. **Publish** stays disabled until you click **Approve rubric**.
10. Publish. You land on the share page with a copy-link box. Open the link in a private window to see the public job page. **Close job** and **Reopen job** toggle it.
11. Audit trail:
    ```bash
    docker compose exec db psql -U handpicked -d handpicked -c 'SELECT kind, model, "toolCalls" FROM "AiRun" ORDER BY "createdAt" DESC LIMIT 3;'
    docker compose exec db psql -U handpicked -d handpicked -c 'SELECT status, version, "rubricApproved" FROM "Job";'
    ```

## Everyday commands (all run in containers)

```bash
docker compose up -d                              # start in background
docker compose logs -f app                        # watch logs
docker compose exec app npm run typecheck         # type-check
docker compose exec app npm install <pkg>         # add a package (updates package.json on the host)
docker compose exec app npx prisma studio         # DB GUI (add a port mapping for 5555 first)
docker compose exec db psql -U handpicked        # SQL shell
docker compose run --rm app npx prisma migrate dev --name <name>   # create a migration after schema changes
docker compose down                               # stop (data kept)
docker compose down -v                            # stop and wipe DB + dependency volumes
```

Until `prisma/migrations/` exists, startup uses `prisma db push` (dev only). Once you create a migration, startup switches to `prisma migrate deploy` automatically. `Dockerfile` is a multi-stage production image; `Dockerfile.dev` plus compose is for development. Commit `package-lock.json`.

## How it works

**Auth and roles**
- `src/auth.config.ts` is the edge-safe config. `src/auth.ts` adds the Prisma adapter and email/password. JWT sessions carry `id` and `role`.
- Email signup picks the role up front. Google/Facebook users pick it at `/onboarding/role`.
- `src/middleware.ts` routes guests, role-less users and wrong-role users.

**AI job-posting assistant**
- `src/lib/job-spec.ts`: `JobSpec` and `Rubric` zod schemas, completeness check, merge, and weight normalization (done in code, not by the LLM).
- `src/lib/job-agent.ts`: the agent's tools: `update_job_spec`, `check_inclusive_language`, `generate_rubric`. None can publish.
- `src/lib/inclusive-language.ts`: rule-based wording checker used by the assistant.
- `src/app/api/chat/route.ts`: streaming agent loop (max 8 steps), per-employer ownership check, conversation saved, each turn logged to `AiRun`.
- `src/app/employer/jobs/[id]/workspace.tsx`: chat, live preview, manual edit and rubric approval.
- `src/app/employer/actions.ts`: create, save, approve, publish, close/reopen. Publish is human-only and re-validated on the server.
- `src/lib/ai.ts`: provider switch via `AI_PROVIDER`.

**Sharing**
- Published jobs have a public page at `/jobs/<id>`. Drafts are never exposed, and the scoring rubric is never shown publicly.
- The link points at your running address, so it only works for other people once the app is hosted publicly.

## Free LLM options

**A. Google Gemini free tier (recommended).** Create a free key at https://aistudio.google.com/apikey and set `GOOGLE_GENERATIVE_AI_API_KEY` in `.env`. It is rate-limited, and on the free tier Google may use prompts to improve its products, so use fake data only. Check Google's current terms. If the default model name is retired, set `AI_MODEL` to a current one.

**B. Ollama, fully local.** No account, and nothing leaves your machine.
```bash
# .env: AI_PROVIDER=ollama
docker compose --profile ollama up -d
docker compose exec ollama ollama pull qwen2.5:7b     # ~4.7 GB; use qwen2.5:3b if RAM is tight
docker compose up -d --force-recreate app
```
Needs about 8 GB of free RAM for 7b. Without a GPU, replies are slow, and small models are less reliable at tool calling.

**C. Anthropic (paid).** Set `AI_PROVIDER=anthropic` and `ANTHROPIC_API_KEY`.

## Troubleshooting

- **Chat shows a missing-key error:** set the key in `.env`, then `docker compose up -d --force-recreate app`.
- **Preview never fills in with Ollama:** the model is too small for reliable tool calling. Try Gemini.
- **Port 5432 already in use:** change `"5432:5432"` to `"5433:5432"` in `docker-compose.yml`.
- **DataGrip or another DB client:** host `localhost`, port 5432, user/password/database all `handpicked`.
- **Full reset (wipes data):** `docker compose down -v`.

## Status and known limitations

Working: signup and login (email, Google, Facebook), role-based routing, the AI job assistant, rubric generation and approval, publishing, public job pages.

Not built yet: candidate job browsing and applications (CV, video and cover letter uploads), the evaluation and ranking pipeline, email verification, password reset, rate limiting, automated tests and CI, and Prisma migrations (the schema is currently synced with `db push`).

## Roadmap

1. Job board with search and filters
2. Candidate applications with file uploads (S3-compatible storage, MinIO locally)
3. Evaluation pipeline: CV parsing, transcript, rubric scoring with evidence, ranking
4. Employer dashboard with ranked candidates and score breakdowns
5. Hardening: tests, CI, validated env config, migrations
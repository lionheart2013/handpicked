#!/bin/sh
set -e
echo "→ Installing dependencies (fast if unchanged)"
npm install --no-audit --no-fund
echo "→ Generating Prisma client"
npx prisma generate
echo "→ Applying database schema"
if [ -d prisma/migrations ]; then
  npx prisma migrate deploy
else
  npx prisma db push --skip-generate   # no migration files yet: sync schema directly (dev only)
fi
echo "→ Starting Next.js"
exec npx next dev -H 0.0.0.0 -p 3000

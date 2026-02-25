#!/bin/sh
set -e

echo "Running database migrations..."
npx prisma migrate deploy

echo "Seeding database (if empty)..."
SEED_COUNT=$(node -e "const {PrismaClient}=require('@prisma/client');const p=new PrismaClient();p.state.count().then(c=>{console.log(c);p.\$disconnect()}).catch(()=>{console.log(0);p.\$disconnect()})" 2>/dev/null || echo "0")
if [ "$SEED_COUNT" = "0" ]; then
  echo "Seeding..."
  npx ts-node prisma/seed.ts 2>&1 || echo "Seed failed (non-fatal, continuing...)"
else
  echo "Database already has data, skipping seed."
fi

echo "Starting application..."
exec node dist/main

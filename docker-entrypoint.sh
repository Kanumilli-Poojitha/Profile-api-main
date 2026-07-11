#!/bin/sh
set -e

echo "Running database migrations..."
npx prisma migrate deploy

echo "Running database seed..."
node -e "
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function seed() {
  try {
    await prisma.user.upsert({ where: { email: 'alice@example.com' }, update: {}, create: { name: 'Alice Johnson', email: 'alice@example.com', registrationDate: new Date('2024-01-15T09:00:00Z') } });
    await prisma.user.upsert({ where: { email: 'bob@example.com' }, update: {}, create: { name: 'Bob Smith', email: 'bob@example.com', registrationDate: new Date('2024-02-20T14:30:00Z') } });
    await prisma.user.upsert({ where: { email: 'charlie@example.com' }, update: {}, create: { name: 'Charlie Davis', email: 'charlie@example.com', registrationDate: new Date('2024-03-10T11:15:00Z') } });
    console.log('Seed completed');
  } finally {
    await prisma.\$disconnect();
  }
}

seed().catch(error => { console.error('Seed failed:', error); process.exit(1); });
"

echo "Starting User Profile API..."
exec node dist/server.js

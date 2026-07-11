import { PrismaClient } from '@prisma/client';

// Test database client
export const testPrisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL || 'mysql://user:password@localhost:3307/userprofiledb_test',
    },
  },
});

export async function cleanDatabase(): Promise<void> {
  await testPrisma.user.deleteMany();
}

export async function disconnectDatabase(): Promise<void> {
  await testPrisma.$disconnect();
}

export async function connectDatabase(): Promise<void> {
  await testPrisma.$connect();
}

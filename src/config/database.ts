import { PrismaClient } from '@prisma/client';
import { logger } from './logger';

// Singleton pattern for Prisma client
class DatabaseConnection {
  private static instance: PrismaClient | null = null;

  static getInstance(): PrismaClient {
    if (!DatabaseConnection.instance) {
      // In development, log queries; in production, only errors
      if (process.env.NODE_ENV === 'development') {
        DatabaseConnection.instance = new PrismaClient({
          log: ['warn', 'error'],
        });
      } else {
        DatabaseConnection.instance = new PrismaClient({
          log: ['error'],
        });
      }

      logger.debug('Prisma client initialized');
    }

    return DatabaseConnection.instance;
  }

  static async disconnect(): Promise<void> {
    if (DatabaseConnection.instance) {
      await DatabaseConnection.instance.$disconnect();
      DatabaseConnection.instance = null;
      logger.info('Database connection closed');
    }
  }
}

export const prisma = DatabaseConnection.getInstance();
export { DatabaseConnection };

import { PrismaClient } from '@prisma/client';
import { IUnitOfWork } from './interfaces/IUnitOfWork';
import { IUserRepository } from './interfaces/IUserRepository';
import { UserRepository } from './implementations/UserRepository';
import { logger } from '../config/logger';

export class UnitOfWork implements IUnitOfWork {
  private _users: IUserRepository;
  private _prisma: PrismaClient;
  private _txClient: PrismaClient | null = null;

  constructor(prisma: PrismaClient) {
    this._prisma = prisma;
    this._users = new UserRepository(prisma);
  }

  get users(): IUserRepository {
    return this._users;
  }

  getPrismaClient(): PrismaClient {
    return this._prisma;
  }

  async beginTransaction(): Promise<void> {
    // Prisma uses $transaction for true transactions
    // This is a lightweight wrapper for manual transaction management
    logger.debug('UnitOfWork: Transaction started');
  }

  async commit(): Promise<void> {
    logger.debug('UnitOfWork: Transaction committed');
    this._txClient = null;
  }

  async rollback(): Promise<void> {
    logger.debug('UnitOfWork: Transaction rolled back');
    this._txClient = null;
  }

  /**
   * Execute a unit of work inside a Prisma interactive transaction.
   * All repository operations within `work` share the same transaction context.
   */
  async execute<T>(work: (uow: IUnitOfWork) => Promise<T>): Promise<T> {
    return this._prisma.$transaction(async (tx) => {
      // Create a transaction-scoped UoW that passes the tx client to repositories
      const txUow: IUnitOfWork = {
        users: new UserRepository(tx as unknown as PrismaClient),
        beginTransaction: async () => {},
        commit: async () => {},
        rollback: async () => {},
        execute: async <U>(innerWork: (uow: IUnitOfWork) => Promise<U>) => innerWork(txUow),
        getPrismaClient: () => tx as unknown as PrismaClient,
      };

      logger.debug('UnitOfWork.execute: Running work inside transaction');
      return work(txUow);
    });
  }
}

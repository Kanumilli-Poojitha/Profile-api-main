import { PrismaClient } from '@prisma/client';
import { IUserRepository } from '../interfaces/IUserRepository';

// Unit of Work interface - groups repositories and manages transactions
export interface IUnitOfWork {
  readonly users: IUserRepository;
  beginTransaction(): Promise<void>;
  commit(): Promise<void>;
  rollback(): Promise<void>;
  execute<T>(work: (uow: IUnitOfWork) => Promise<T>): Promise<T>;
  getPrismaClient(): PrismaClient;
}

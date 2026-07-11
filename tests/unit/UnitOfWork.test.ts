import { UnitOfWork } from '../../src/repositories/UnitOfWork';
import { PrismaClient } from '@prisma/client';

describe('UnitOfWork', () => {
  const mockTransaction = jest.fn().mockImplementation((fn: Function) => fn('mock-tx'));
  const mockPrisma = {
    $transaction: mockTransaction,
  } as unknown as PrismaClient;

  it('should instantiate and return prisma client', () => {
    const uow = new UnitOfWork(mockPrisma);

    expect(uow.getPrismaClient()).toBe(mockPrisma);
    expect(uow.users).toBeDefined();
  });

  it('should support beginTransaction, commit, and rollback no-ops', async () => {
    const uow = new UnitOfWork(mockPrisma);

    await expect(uow.beginTransaction()).resolves.toBeUndefined();
    await expect(uow.commit()).resolves.toBeUndefined();
    await expect(uow.rollback()).resolves.toBeUndefined();
  });

  it('should execute work in transaction', async () => {
    const uow = new UnitOfWork(mockPrisma);
    const mockWork = jest.fn().mockResolvedValue('success');

    const result = await uow.execute(mockWork);

    expect(result).toBe('success');
    expect(mockTransaction).toHaveBeenCalledTimes(1);
    expect(mockWork).toHaveBeenCalledTimes(1);
  });

  it('should support nested execute within interactive transaction', async () => {
    const uow = new UnitOfWork(mockPrisma);

    await uow.execute(async (txUow) => {
      expect(txUow.users).toBeDefined();
      const innerResult = await txUow.execute(async () => 'nested');
      expect(innerResult).toBe('nested');
      await txUow.beginTransaction();
      await txUow.commit();
      await txUow.rollback();
      expect(txUow.getPrismaClient()).toBeDefined();
    });
  });
});

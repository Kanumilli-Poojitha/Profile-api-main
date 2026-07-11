import { UserRepository } from '../../src/repositories/implementations/UserRepository';
import { PrismaClient } from '@prisma/client';

// Mock Prisma client
const mockPrismaUser = {
  findMany: jest.fn(),
  findUnique: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  count: jest.fn(),
};

const mockPrisma = {
  user: mockPrismaUser,
} as unknown as PrismaClient;

describe('UserRepository', () => {
  let repository: UserRepository;

  const mockUser = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    name: 'Alice Johnson',
    email: 'alice@example.com',
    registrationDate: new Date('2024-01-15'),
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    repository = new UserRepository(mockPrisma);
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it('should return paginated users with total count', async () => {
      mockPrismaUser.findMany.mockResolvedValue([mockUser]);
      mockPrismaUser.count.mockResolvedValue(1);

      const result = await repository.findAll({ page: 1, limit: 10 });

      expect(result.users).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(mockPrismaUser.findMany).toHaveBeenCalledWith({
        skip: 0,
        take: 10,
        orderBy: { registrationDate: 'desc' },
      });
    });

    it('should calculate correct skip for page 2', async () => {
      mockPrismaUser.findMany.mockResolvedValue([]);
      mockPrismaUser.count.mockResolvedValue(20);

      await repository.findAll({ page: 2, limit: 10 });

      expect(mockPrismaUser.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 10, take: 10 })
      );
    });

    it('should return empty array when no users exist', async () => {
      mockPrismaUser.findMany.mockResolvedValue([]);
      mockPrismaUser.count.mockResolvedValue(0);

      const result = await repository.findAll({ page: 1, limit: 10 });

      expect(result.users).toHaveLength(0);
      expect(result.total).toBe(0);
    });
  });

  describe('findById', () => {
    it('should return user when found', async () => {
      mockPrismaUser.findUnique.mockResolvedValue(mockUser);

      const result = await repository.findById(mockUser.id);

      expect(result).toEqual(mockUser);
      expect(mockPrismaUser.findUnique).toHaveBeenCalledWith({
        where: { id: mockUser.id },
      });
    });

    it('should return null when user not found', async () => {
      mockPrismaUser.findUnique.mockResolvedValue(null);

      const result = await repository.findById('non-existent-id');

      expect(result).toBeNull();
    });
  });

  describe('findByEmail', () => {
    it('should return user when email found', async () => {
      mockPrismaUser.findUnique.mockResolvedValue(mockUser);

      const result = await repository.findByEmail('alice@example.com');

      expect(result).toEqual(mockUser);
    });

    it('should return null for unknown email', async () => {
      mockPrismaUser.findUnique.mockResolvedValue(null);

      const result = await repository.findByEmail('unknown@example.com');

      expect(result).toBeNull();
    });
  });

  describe('create', () => {
    it('should create and return new user', async () => {
      mockPrismaUser.create.mockResolvedValue(mockUser);

      const result = await repository.create({
        name: 'Alice Johnson',
        email: 'alice@example.com',
      });

      expect(result).toEqual(mockUser);
      expect(mockPrismaUser.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          name: 'Alice Johnson',
          email: 'alice@example.com',
        }),
      });
    });

    it('should set registrationDate when provided', async () => {
      const registrationDate = new Date('2024-06-01');
      mockPrismaUser.create.mockResolvedValue({ ...mockUser, registrationDate });

      await repository.create({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        registrationDate,
      });

      expect(mockPrismaUser.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ registrationDate }),
      });
    });
  });

  describe('update', () => {
    it('should update user fields', async () => {
      const updated = { ...mockUser, name: 'Alice Updated' };
      mockPrismaUser.update.mockResolvedValue(updated);

      const result = await repository.update(mockUser.id, { name: 'Alice Updated' });

      expect(result.name).toBe('Alice Updated');
      expect(mockPrismaUser.update).toHaveBeenCalledWith({
        where: { id: mockUser.id },
        data: { name: 'Alice Updated' },
      });
    });

    it('should only update provided fields', async () => {
      mockPrismaUser.update.mockResolvedValue({ ...mockUser, email: 'new@example.com' });

      await repository.update(mockUser.id, { email: 'new@example.com' });

      expect(mockPrismaUser.update).toHaveBeenCalledWith({
        where: { id: mockUser.id },
        data: { email: 'new@example.com' },
      });
    });
  });

  describe('delete', () => {
    it('should delete user by id', async () => {
      mockPrismaUser.delete.mockResolvedValue(mockUser);

      await repository.delete(mockUser.id);

      expect(mockPrismaUser.delete).toHaveBeenCalledWith({
        where: { id: mockUser.id },
      });
    });
  });

  describe('existsById', () => {
    it('should return true when user exists', async () => {
      mockPrismaUser.count.mockResolvedValue(1);

      const result = await repository.existsById(mockUser.id);

      expect(result).toBe(true);
    });

    it('should return false when user does not exist', async () => {
      mockPrismaUser.count.mockResolvedValue(0);

      const result = await repository.existsById('non-existent');

      expect(result).toBe(false);
    });
  });

  describe('existsByEmail', () => {
    it('should return true when email exists', async () => {
      mockPrismaUser.count.mockResolvedValue(1);

      const result = await repository.existsByEmail('alice@example.com');

      expect(result).toBe(true);
    });

    it('should return false when email not found', async () => {
      mockPrismaUser.count.mockResolvedValue(0);

      const result = await repository.existsByEmail('nobody@example.com');

      expect(result).toBe(false);
    });
  });
});

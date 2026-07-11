import { UserService } from '../../src/services/UserService';
import { IUnitOfWork } from '../../src/repositories/interfaces/IUnitOfWork';
import { IUserRepository } from '../../src/repositories/interfaces/IUserRepository';
import { AppError } from '../../src/utils/AppError';

const mockUserRepo: jest.Mocked<IUserRepository> = {
  findAll: jest.fn(),
  findById: jest.fn(),
  findByEmail: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  existsById: jest.fn(),
  existsByEmail: jest.fn(),
};

const mockUow: jest.Mocked<IUnitOfWork> = {
  users: mockUserRepo,
  beginTransaction: jest.fn(),
  commit: jest.fn(),
  rollback: jest.fn(),
  execute: jest.fn().mockImplementation((work: (uow: IUnitOfWork) => Promise<unknown>) => work(mockUow)),
  getPrismaClient: jest.fn(),
};

describe('UserService', () => {
  let service: UserService;

  const mockUser = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    name: 'Alice Johnson',
    email: 'alice@example.com',
    registrationDate: new Date('2024-01-15'),
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    service = new UserService(mockUow);
    jest.clearAllMocks();
    // Reset execute to pass-through by default
    mockUow.execute.mockImplementation((work) => work(mockUow));
  });

  describe('getAllUsers', () => {
    it('should return paginated users', async () => {
      mockUserRepo.findAll.mockResolvedValue({ users: [mockUser], total: 1 });

      const result = await service.getAllUsers({ page: 1, limit: 10 });

      expect(result.data).toHaveLength(1);
      expect(result.pagination.total).toBe(1);
      expect(result.pagination.page).toBe(1);
      expect(result.pagination.limit).toBe(10);
      expect(result.pagination.totalPages).toBe(1);
    });

    it('should calculate total pages correctly', async () => {
      mockUserRepo.findAll.mockResolvedValue({ users: [], total: 25 });

      const result = await service.getAllUsers({ page: 1, limit: 10 });

      expect(result.pagination.totalPages).toBe(3);
    });

    it('should return empty result when no users', async () => {
      mockUserRepo.findAll.mockResolvedValue({ users: [], total: 0 });

      const result = await service.getAllUsers({ page: 1, limit: 10 });

      expect(result.data).toHaveLength(0);
      expect(result.pagination.total).toBe(0);
    });
  });

  describe('getUserById', () => {
    it('should return user when found', async () => {
      mockUserRepo.findById.mockResolvedValue(mockUser);

      const result = await service.getUserById(mockUser.id);

      expect(result.id).toBe(mockUser.id);
      expect(result.email).toBe(mockUser.email);
    });

    it('should throw 404 when user not found', async () => {
      mockUserRepo.findById.mockResolvedValue(null);

      await expect(service.getUserById('non-existent-id')).rejects.toThrow(AppError);
      await expect(service.getUserById('non-existent-id')).rejects.toMatchObject({
        statusCode: 404,
        errorCode: 'USER_NOT_FOUND',
      });
    });
  });

  describe('createUser', () => {
    it('should create a new user', async () => {
      mockUserRepo.findByEmail.mockResolvedValue(null);
      mockUserRepo.create.mockResolvedValue(mockUser);

      const result = await service.createUser({
        name: 'Alice Johnson',
        email: 'alice@example.com',
      });

      expect(result.email).toBe('alice@example.com');
      expect(mockUserRepo.create).toHaveBeenCalledTimes(1);
    });

    it('should throw 409 when email already exists', async () => {
      mockUserRepo.findByEmail.mockResolvedValue(mockUser);

      await expect(
        service.createUser({ name: 'Alice', email: 'alice@example.com' })
      ).rejects.toThrow(AppError);

      await expect(
        service.createUser({ name: 'Alice', email: 'alice@example.com' })
      ).rejects.toMatchObject({
        statusCode: 409,
        errorCode: 'USER_EMAIL_CONFLICT',
      });

      expect(mockUserRepo.create).not.toHaveBeenCalled();
    });
  });

  describe('updateUser', () => {
    it('should update existing user', async () => {
      const updated = { ...mockUser, name: 'Alice Updated' };
      mockUserRepo.findById.mockResolvedValue(mockUser);
      mockUserRepo.findByEmail.mockResolvedValue(null);
      mockUserRepo.update.mockResolvedValue(updated);

      const result = await service.updateUser(mockUser.id, { name: 'Alice Updated' });

      expect(result.name).toBe('Alice Updated');
    });

    it('should throw 404 when user not found', async () => {
      mockUserRepo.findById.mockResolvedValue(null);

      await expect(
        service.updateUser('non-existent', { name: 'Test' })
      ).rejects.toMatchObject({ statusCode: 404 });
    });

    it('should throw 409 when email is taken by another user', async () => {
      const otherUser = { ...mockUser, id: 'other-id', email: 'taken@example.com' };
      mockUserRepo.findById.mockResolvedValue(mockUser);
      mockUserRepo.findByEmail.mockResolvedValue(otherUser);

      await expect(
        service.updateUser(mockUser.id, { email: 'taken@example.com' })
      ).rejects.toMatchObject({ statusCode: 409, errorCode: 'USER_EMAIL_CONFLICT' });
    });

    it('should allow updating with same email', async () => {
      const updated = { ...mockUser };
      mockUserRepo.findById.mockResolvedValue(mockUser);
      mockUserRepo.update.mockResolvedValue(updated);

      // Same email as existing - no email conflict check needed
      const result = await service.updateUser(mockUser.id, { name: 'New Name' });

      expect(result).toBeDefined();
    });
  });

  describe('deleteUser', () => {
    it('should delete existing user', async () => {
      mockUserRepo.existsById.mockResolvedValue(true);
      mockUserRepo.delete.mockResolvedValue(undefined);

      await service.deleteUser(mockUser.id);

      expect(mockUserRepo.delete).toHaveBeenCalledWith(mockUser.id);
    });

    it('should throw 404 when user not found', async () => {
      mockUserRepo.existsById.mockResolvedValue(false);

      await expect(service.deleteUser('non-existent')).rejects.toMatchObject({
        statusCode: 404,
      });

      expect(mockUserRepo.delete).not.toHaveBeenCalled();
    });
  });

  describe('getUserRaw', () => {
    it('should return raw user model', async () => {
      mockUserRepo.findById.mockResolvedValue(mockUser);

      const result = await service.getUserRaw(mockUser.id);

      expect(result).toEqual(mockUser);
    });

    it('should throw 404 when user not found', async () => {
      mockUserRepo.findById.mockResolvedValue(null);

      await expect(service.getUserRaw('missing')).rejects.toMatchObject({ statusCode: 404 });
    });
  });
});

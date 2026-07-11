import { PrismaClient } from '@prisma/client';
import { IUserRepository, FindAllOptions, FindAllResult } from '../interfaces/IUserRepository';
import { User } from '../../models/User';
import { CreateUserDto, UpdateUserDto } from '../../dto/UserDto';
import { logger } from '../../config/logger';

type PrismaTransaction = Parameters<Parameters<PrismaClient['$transaction']>[0]>[0];

export class UserRepository implements IUserRepository {
  private readonly client: PrismaClient | PrismaTransaction;

  constructor(client: PrismaClient | PrismaTransaction) {
    this.client = client;
  }

  async findAll(options: FindAllOptions): Promise<FindAllResult> {
    const { page, limit } = options;
    const skip = (page - 1) * limit;

    logger.debug({ page, limit, skip }, 'UserRepository.findAll called');

    const [users, total] = await Promise.all([
      (this.client as PrismaClient).user.findMany({
        skip,
        take: limit,
        orderBy: { registrationDate: 'desc' },
      }),
      (this.client as PrismaClient).user.count(),
    ]);

    return { users: users as User[], total };
  }

  async findById(id: string): Promise<User | null> {
    logger.debug({ id }, 'UserRepository.findById called');

    const user = await (this.client as PrismaClient).user.findUnique({
      where: { id },
    });

    return user as User | null;
  }

  async findByEmail(email: string): Promise<User | null> {
    logger.debug({ email }, 'UserRepository.findByEmail called');

    const user = await (this.client as PrismaClient).user.findUnique({
      where: { email },
    });

    return user as User | null;
  }

  async create(data: CreateUserDto): Promise<User> {
    logger.debug({ email: data.email }, 'UserRepository.create called');

    const user = await (this.client as PrismaClient).user.create({
      data: {
        name: data.name,
        email: data.email,
        registrationDate: data.registrationDate || new Date(),
      },
    });

    return user as User;
  }

  async update(id: string, data: UpdateUserDto): Promise<User> {
    logger.debug({ id, fields: Object.keys(data) }, 'UserRepository.update called');

    const user = await (this.client as PrismaClient).user.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.email !== undefined && { email: data.email }),
      },
    });

    return user as User;
  }

  async delete(id: string): Promise<void> {
    logger.debug({ id }, 'UserRepository.delete called');

    await (this.client as PrismaClient).user.delete({
      where: { id },
    });
  }

  async existsById(id: string): Promise<boolean> {
    const count = await (this.client as PrismaClient).user.count({
      where: { id },
    });
    return count > 0;
  }

  async existsByEmail(email: string): Promise<boolean> {
    const count = await (this.client as PrismaClient).user.count({
      where: { email },
    });
    return count > 0;
  }
}

import { IUnitOfWork } from '../repositories/interfaces/IUnitOfWork';
import { User } from '../models/User';
import { CreateUserDto, UpdateUserDto, PaginatedResponseDto, UserResponseDto, toUserResponseDto } from '../dto/UserDto';
import { AppError } from '../utils/AppError';
import { logger } from '../config/logger';
import { FindAllOptions } from '../repositories/interfaces/IUserRepository';

export class UserService {
  constructor(private readonly uow: IUnitOfWork) {}

  async getAllUsers(options: FindAllOptions): Promise<PaginatedResponseDto<UserResponseDto>> {
    logger.info({ page: options.page, limit: options.limit }, 'UserService.getAllUsers');

    const { users, total } = await this.uow.users.findAll(options);
    const totalPages = Math.ceil(total / options.limit);

    return {
      data: users.map(toUserResponseDto),
      pagination: {
        total,
        page: options.page,
        limit: options.limit,
        totalPages,
      },
    };
  }

  async getUserById(id: string): Promise<UserResponseDto> {
    logger.info({ id }, 'UserService.getUserById');

    const user = await this.uow.users.findById(id);

    if (!user) {
      throw AppError.notFound('User', id);
    }

    return toUserResponseDto(user);
  }

  async createUser(data: CreateUserDto): Promise<UserResponseDto> {
    logger.info({ email: data.email }, 'UserService.createUser');

    // Check for duplicate email
    const existing = await this.uow.users.findByEmail(data.email);
    if (existing) {
      throw AppError.conflict(
        `A user with email '${data.email}' already exists.`,
        'USER_EMAIL_CONFLICT'
      );
    }

    const user = await this.uow.execute(async (uow) => {
      return uow.users.create(data);
    });

    logger.info({ id: user.id, email: user.email }, 'User created successfully');

    return toUserResponseDto(user);
  }

  async updateUser(id: string, data: UpdateUserDto): Promise<UserResponseDto> {
    logger.info({ id }, 'UserService.updateUser');

    // Verify user exists
    const existing = await this.uow.users.findById(id);
    if (!existing) {
      throw AppError.notFound('User', id);
    }

    // Check email conflict if updating email
    if (data.email && data.email !== existing.email) {
      const emailTaken = await this.uow.users.findByEmail(data.email);
      if (emailTaken) {
        throw AppError.conflict(
          `A user with email '${data.email}' already exists.`,
          'USER_EMAIL_CONFLICT'
        );
      }
    }

    const updated = await this.uow.execute(async (uow) => {
      return uow.users.update(id, data);
    });

    logger.info({ id: updated.id }, 'User updated successfully');

    return toUserResponseDto(updated);
  }

  async deleteUser(id: string): Promise<void> {
    logger.info({ id }, 'UserService.deleteUser');

    const exists = await this.uow.users.existsById(id);
    if (!exists) {
      throw AppError.notFound('User', id);
    }

    await this.uow.execute(async (uow) => {
      await uow.users.delete(id);
    });

    logger.info({ id }, 'User deleted successfully');
  }

  async getUserRaw(id: string): Promise<User> {
    const user = await this.uow.users.findById(id);
    if (!user) {
      throw AppError.notFound('User', id);
    }
    return user;
  }
}

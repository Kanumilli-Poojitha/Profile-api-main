import { User } from '../../models/User';
import { CreateUserDto, UpdateUserDto } from '../../dto/UserDto';

export interface FindAllOptions {
  page: number;
  limit: number;
}

export interface FindAllResult {
  users: User[];
  total: number;
}

// Repository interface - the contract that all user repositories must fulfill
export interface IUserRepository {
  findAll(options: FindAllOptions): Promise<FindAllResult>;
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  create(data: CreateUserDto): Promise<User>;
  update(id: string, data: UpdateUserDto): Promise<User>;
  delete(id: string): Promise<void>;
  existsById(id: string): Promise<boolean>;
  existsByEmail(email: string): Promise<boolean>;
}

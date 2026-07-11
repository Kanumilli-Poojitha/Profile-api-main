import { User, EnrichedData } from '../models/User';

export interface CreateUserDto {
  name: string;
  email: string;
  registrationDate?: Date;
}

export interface UpdateUserDto {
  name?: string;
  email?: string;
}

export interface UserResponseDto {
  id: string;
  name: string;
  email: string;
  registrationDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface EnrichedUserResponseDto extends UserResponseDto {
  enrichedData: EnrichedData | null;
  enrichedDataStatus: 'available' | 'unavailable';
  message?: string;
}

export interface PaginatedResponseDto<T> {
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export function toUserResponseDto(user: User): UserResponseDto {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    registrationDate: user.registrationDate.toISOString(),
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

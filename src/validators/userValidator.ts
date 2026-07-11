import { z } from 'zod';

// UUID validation helper
const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const uuidSchema = z.string().regex(uuidRegex, {
  message: 'Invalid UUID format. Must be a valid UUID v4.',
});

export const createUserSchema = z.object({
  name: z
    .string({ required_error: 'Name is required' })
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must not exceed 100 characters')
    .regex(/^[a-zA-Z\s'-]+$/, 'Name may only contain letters, spaces, hyphens, and apostrophes'),
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .toLowerCase()
    .email('Invalid email address format')
    .max(255, 'Email must not exceed 255 characters'),
  registrationDate: z
    .string()
    .datetime({ message: 'Invalid date format. Use ISO 8601 format (e.g., 2024-01-15T09:00:00Z).' })
    .optional()
    .transform((val) => (val ? new Date(val) : new Date())),
});

export const updateUserSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(100, 'Name must not exceed 100 characters')
      .regex(/^[a-zA-Z\s'-]+$/, 'Name may only contain letters, spaces, hyphens, and apostrophes')
      .optional(),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email('Invalid email address format')
      .max(255, 'Email must not exceed 255 characters')
      .optional(),
  })
  .refine((data) => data.name !== undefined || data.email !== undefined, {
    message: 'At least one field (name or email) must be provided for update',
  });

const paginationInteger = (field: string, maximum?: number) =>
  z
    .string()
    .optional()
    .transform((val) => (val === undefined ? undefined : Number(val)))
    .refine((val) => val === undefined || Number.isInteger(val), {
      message: `${field} must be an integer`,
    })
    .refine((val) => val === undefined || val >= 1, {
      message: `${field} must be greater than or equal to 1`,
    })
    .refine((val) => val === undefined || maximum === undefined || val <= maximum, {
      message: `${field} must be less than or equal to ${maximum}`,
    });

export const paginationSchema = z.object({
  page: paginationInteger('page').transform((val) => val ?? 1),
  limit: paginationInteger('limit', 100).transform((val) => val ?? 10),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type PaginationInput = z.infer<typeof paginationSchema>;

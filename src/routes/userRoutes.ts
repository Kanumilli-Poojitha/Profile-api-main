import { Router } from 'express';
import { UserController } from '../controllers/UserController';
import { validate } from '../middleware/validator';
import { createUserSchema, updateUserSchema, uuidSchema, paginationSchema } from '../validators/userValidator';
import { z } from 'zod';

export function createUserRouter(controller: UserController): Router {
  const router = Router();

  /**
   * @openapi
   * /api/users:
   *   get:
   *     tags: [Users]
   *     summary: Get all users (paginated)
   */
  router.get(
    '/',
    validate(paginationSchema, 'query'),
    controller.getAll
  );

  /**
   * @openapi
   * /api/users/{id}:
   *   get:
   *     tags: [Users]
   *     summary: Get user by ID
   */
  router.get(
    '/:id',
    validate(z.object({ id: uuidSchema }), 'params'),
    controller.getById
  );

  /**
   * @openapi
   * /api/users:
   *   post:
   *     tags: [Users]
   *     summary: Create user
   */
  router.post(
    '/',
    validate(createUserSchema, 'body'),
    controller.create
  );

  /**
   * @openapi
   * /api/users/{id}:
   *   put:
   *     tags: [Users]
   *     summary: Update user
   */
  router.put(
    '/:id',
    validate(z.object({ id: uuidSchema }), 'params'),
    validate(updateUserSchema, 'body'),
    controller.update
  );

  /**
   * @openapi
   * /api/users/{id}:
   *   delete:
   *     tags: [Users]
   *     summary: Delete user
   */
  router.delete(
    '/:id',
    validate(z.object({ id: uuidSchema }), 'params'),
    controller.delete
  );

  /**
   * @openapi
   * /api/users/{id}/enriched:
   *   get:
   *     tags: [Users]
   *     summary: Get enriched user
   */
  router.get(
    '/:id/enriched',
    validate(z.object({ id: uuidSchema }), 'params'),
    controller.getEnriched
  );

  return router;
}

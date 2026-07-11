import { Router } from 'express';
import { UserController } from '../controllers/UserController';
import { HealthController } from '../controllers/HealthController';
import { createUserRouter } from './userRoutes';
import { createHealthRouter } from './healthRoutes';

export function createRouter(
  userController: UserController
): Router {
  const router = Router();

  router.use('/users', createUserRouter(userController));

  return router;
}

export function createHealthRouterMount(healthController: HealthController): Router {
  return createHealthRouter(healthController);
}

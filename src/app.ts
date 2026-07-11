import express, { Application } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';

import { env } from './config/env';
import { swaggerSpec } from './config/swagger';
import { logger } from './config/logger';
import { prisma } from './config/database';
import { requestLogger } from './middleware/requestLogger';
import { rateLimiter } from './middleware/rateLimiter';
import { sanitizer } from './middleware/sanitizer';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { enrichmentClient } from './external/enrichmentClient';
import { createCircuitBreaker } from './external/circuitBreaker';
import { UnitOfWork } from './repositories/UnitOfWork';
import { UserService } from './services/UserService';
import { EnrichmentService } from './services/EnrichmentService';
import { UserController } from './controllers/UserController';
import { HealthController } from './controllers/HealthController';
import { createRouter, createHealthRouterMount } from './routes/index';

export function createApp(): Application {
  const app = express();

  // ─── Security Middleware ──────────────────────────────────────────────────
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"], // Required for Swagger UI
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:'],
      },
    },
  }));

  app.use(cors({
    origin: env.CORS_ORIGIN,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }));

  // ─── Core Middleware ──────────────────────────────────────────────────────
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(sanitizer);
  app.use(rateLimiter);

  // ─── Logging ─────────────────────────────────────────────────────────────
  if (env.NODE_ENV !== 'test') {
    app.use(requestLogger);
  }

  // ─── Swagger Documentation ────────────────────────────────────────────────
  app.use(
    '/api-docs',
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec, {
      explorer: true,
      customSiteTitle: 'User Profile API Docs',
      swaggerOptions: {
        persistAuthorization: true,
        displayRequestDuration: true,
      },
    })
  );

  // Expose raw OpenAPI spec
  app.get('/api-docs.json', (_req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerSpec);
  });

  // ─── Dependency Injection ─────────────────────────────────────────────────
  const uow = new UnitOfWork(prisma);
  const circuitBreaker = createCircuitBreaker(enrichmentClient);
  const userService = new UserService(uow);
  const enrichmentService = new EnrichmentService(userService, circuitBreaker);
  const userController = new UserController(userService, enrichmentService);
  const healthController = new HealthController(enrichmentService);

  // ─── Routes ───────────────────────────────────────────────────────────────
  app.use('/health', createHealthRouterMount(healthController));
  app.use(env.API_PREFIX, createRouter(userController));

  // ─── Error Handling ───────────────────────────────────────────────────────
  app.use(notFoundHandler);
  app.use(errorHandler);

  logger.info(
    {
      apiPrefix: env.API_PREFIX,
      docsUrl: '/api-docs',
      environment: env.NODE_ENV,
    },
    'Express application initialized'
  );

  return app;
}

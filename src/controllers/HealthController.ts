import { Request, Response } from 'express';
import { prisma } from '../config/database';
import { EnrichmentService } from '../services/EnrichmentService';
import { asyncHandler } from '../utils/asyncHandler';
import { logger } from '../config/logger';

export class HealthController {
  constructor(private readonly enrichmentService: EnrichmentService) {}

  /**
   * @openapi
   * /health:
   *   get:
   *     tags: [Health]
   *     summary: API health check
   *     description: Returns the health status of the API including database and enrichment service.
   *     responses:
   *       200:
   *         description: Service is healthy or degraded
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/HealthResponse'
   *       503:
   *         description: Service is unhealthy
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/HealthResponse'
   */
  check = asyncHandler(async (_req: Request, res: Response) => {
    const startTime = Date.now();
    let dbStatus: 'connected' | 'disconnected' = 'disconnected';
    let dbLatencyMs = 0;

    // Check database connectivity
    try {
      const dbStart = Date.now();
      await prisma.$queryRaw`SELECT 1`;
      dbLatencyMs = Date.now() - dbStart;
      dbStatus = 'connected';
    } catch (err) {
      logger.error({ err }, 'Health check: database connection failed');
    }

    const cbInfo = this.enrichmentService.getCircuitBreakerState();

    const isHealthy = dbStatus === 'connected';
    const isDegraded = dbStatus === 'connected' && cbInfo.state !== 'closed';

    const statusCode = isHealthy ? 200 : 503;
    const status = !isHealthy ? 'unhealthy' : isDegraded ? 'degraded' : 'healthy';

    logger.info({ status, dbStatus, cbState: cbInfo.state }, 'Health check completed');

    res.status(statusCode).json({
      status,
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      uptime: process.uptime(),
      responseTimeMs: Date.now() - startTime,
      services: {
        database: {
          status: dbStatus,
          latencyMs: dbLatencyMs,
        },
        enrichmentService: {
          status: cbInfo.state === 'open' ? 'unavailable' : 'available',
          circuitBreakerState: cbInfo.state,
          stats: {
            totalRequests: cbInfo.stats.fires,
            failures: cbInfo.stats.failures,
            successes: cbInfo.stats.successes,
            timeouts: cbInfo.stats.timeouts,
            rejects: cbInfo.stats.rejects,
          },
        },
      },
    });
  });
}

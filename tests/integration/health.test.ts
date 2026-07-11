/* eslint-disable no-var, @typescript-eslint/no-explicit-any */
import request from 'supertest';
import { createApp } from '../../src/app';
import { Application } from 'express';

var mockPrisma: any;

jest.mock('../../src/config/database', () => {
  mockPrisma = {
    user: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    $queryRaw: jest.fn().mockResolvedValue([{ 1: 1 }]),
    $transaction: jest.fn().mockImplementation((fn: Function) => fn(mockPrisma)),
    $connect: jest.fn(),
    $disconnect: jest.fn(),
    $on: jest.fn(),
  };

  return {
    prisma: mockPrisma,
    DatabaseConnection: {
      getInstance: () => mockPrisma,
      disconnect: jest.fn(),
    },
  };
});

jest.mock('../../src/external/enrichmentClient', () => ({
  enrichmentClient: {
    get: jest.fn(),
    defaults: { raxConfig: {} },
    interceptors: {
      request: { use: jest.fn() },
      response: { use: jest.fn() },
    },
  },
  createEnrichmentClient: jest.fn(),
}));

describe('Health API - Integration Tests', () => {
  let app: Application;

  beforeAll(() => {
    app = createApp();
  });

  describe('GET /health', () => {
    it('should return 200 when database is connected', async () => {
      mockPrisma.$queryRaw.mockResolvedValue([{ '1': 1 }]);

      const res = await request(app).get('/health');

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('status');
      expect(res.body).toHaveProperty('timestamp');
      expect(res.body).toHaveProperty('version', '1.0.0');
      expect(res.body).toHaveProperty('uptime');
      expect(res.body).toHaveProperty('services');
      expect(res.body.services).toHaveProperty('database');
      expect(res.body.services).toHaveProperty('enrichmentService');
    });

    it('should return 503 when database is down', async () => {
      mockPrisma.$queryRaw.mockRejectedValue(new Error('Connection refused'));

      const res = await request(app).get('/health');

      expect(res.status).toBe(503);
      expect(res.body.status).toBe('unhealthy');
      expect(res.body.services.database.status).toBe('disconnected');
    });

    it('should include circuit breaker state in response', async () => {
      mockPrisma.$queryRaw.mockResolvedValue([{ '1': 1 }]);

      const res = await request(app).get('/health');

      expect(res.body.services.enrichmentService).toHaveProperty('circuitBreakerState');
      expect(['open', 'closed', 'half-open']).toContain(
        res.body.services.enrichmentService.circuitBreakerState
      );
    });

    it('should not be affected by rate limiter', async () => {
      mockPrisma.$queryRaw.mockResolvedValue([{ '1': 1 }]);

      // Health endpoint should be excluded from rate limiting
      for (let i = 0; i < 5; i++) {
        const res = await request(app).get('/health');
        expect(res.status).toBeLessThan(430);
      }
    });
  });
});

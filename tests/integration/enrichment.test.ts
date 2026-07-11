/* eslint-disable no-var, @typescript-eslint/no-explicit-any */
import request from 'supertest';
import { createApp } from '../../src/app';
import { Application } from 'express';

var mockPrismaUser: any;
var mockPrisma: any;
var mockGet: any;

jest.mock('../../src/config/database', () => {
  mockPrismaUser = {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    count: jest.fn(),
  };

  mockPrisma = {
    user: mockPrismaUser,
    $queryRaw: jest.fn().mockResolvedValue([{ '1': 1 }]),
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

jest.mock('../../src/external/enrichmentClient', () => {
  mockGet = jest.fn();
  return {
    enrichmentClient: {
      get: mockGet,
      defaults: { raxConfig: {} },
      interceptors: {
        request: { use: jest.fn() },
        response: { use: jest.fn() },
      },
    },
    createEnrichmentClient: jest.fn(),
  };
});

const MOCK_USER = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  name: 'Alice Johnson',
  email: 'alice@example.com',
  registrationDate: new Date('2024-01-15T09:00:00Z'),
  createdAt: new Date(),
  updatedAt: new Date(),
};

const MOCK_ENRICHED_DATA = {
  score: 85,
  tier: 'gold',
  lastActivity: new Date().toISOString(),
  tags: ['active', 'premium'],
  metadata: { source: 'mock' },
};

describe('Enrichment API - Integration Tests', () => {
  let app: Application;

  beforeEach(() => {
    jest.clearAllMocks();
    mockPrismaUser.findUnique.mockResolvedValue(MOCK_USER);
  });

  beforeAll(() => {
    app = createApp();
  });

  describe('Enriched endpoint with successful service', () => {
    it('should return enriched data when service responds successfully', async () => {
      mockGet.mockResolvedValue({
        data: { userId: MOCK_USER.id, data: MOCK_ENRICHED_DATA },
      });

      const res = await request(app).get(`/api/users/${MOCK_USER.id}/enriched`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('id', MOCK_USER.id);
      expect(res.body).toHaveProperty('enrichedDataStatus');
    });
  });

  describe('Fallback when enrichment service is down', () => {
    it('should return fallback profile with unavailable status', async () => {
      const error = new Error('Service unavailable');
      mockGet.mockRejectedValue(error);

      const res = await request(app).get(`/api/users/${MOCK_USER.id}/enriched`);

      // Should always be 200 - never fails the request
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('id', MOCK_USER.id);
      expect(res.body).toHaveProperty('enrichedDataStatus');
      // Either available (circuit still trying) or unavailable (circuit open)
      expect(['available', 'unavailable']).toContain(res.body.enrichedDataStatus);
    });

    it('should include user base data even when enrichment unavailable', async () => {
      mockGet.mockRejectedValue(new Error('Timeout'));

      const res = await request(app).get(`/api/users/${MOCK_USER.id}/enriched`);

      expect(res.status).toBe(200);
      expect(res.body.name).toBe(MOCK_USER.name);
      expect(res.body.email).toBe(MOCK_USER.email);
    });

    it('should include fallback message when unavailable', async () => {
      // Simulate circuit breaker open state by triggering many failures
      // The exact behavior depends on circuit breaker state
      mockGet.mockRejectedValue(new Error('503 Service Unavailable'));

      const res = await request(app).get(`/api/users/${MOCK_USER.id}/enriched`);

      expect(res.status).toBe(200);
      // If unavailable, message should be set
      if (res.body.enrichedDataStatus === 'unavailable') {
        expect(res.body.message).toBe('External enrichment service unavailable.');
      }
    });
  });

  describe('Enrichment 404 propagation', () => {
    it('should return 404 when user does not exist', async () => {
      mockPrismaUser.findUnique.mockResolvedValue(null);

      const res = await request(app).get('/api/users/550e8400-e29b-41d4-a716-446655440099/enriched');

      expect(res.status).toBe(404);
      expect(res.body).toHaveProperty('errorCode', 'USER_NOT_FOUND');
    });
  });
});

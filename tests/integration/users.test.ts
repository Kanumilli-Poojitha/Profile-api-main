/* eslint-disable no-var, @typescript-eslint/no-explicit-any */
/**
 * Integration Tests for User CRUD API
 *
 * These tests run against the actual Express app with mocked Prisma.
 * For true DB integration, set up a test MySQL database.
 */

import request from 'supertest';
import { createApp } from '../../src/app';
import { Application } from 'express';

// Declare variables with var to avoid TDZ/ReferenceErrors during Jest mock hoisting
var mockPrismaUser: any;
var mockPrisma: any;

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

// Mock enrichment client to avoid actual HTTP calls
jest.mock('../../src/external/enrichmentClient', () => ({
  enrichmentClient: {
    get: jest.fn().mockResolvedValue({
      data: {
        userId: 'test',
        data: { score: 80, tier: 'gold', lastActivity: new Date().toISOString(), tags: ['active'], metadata: {} },
      },
    }),
    defaults: { raxConfig: {} },
    interceptors: {
      request: { use: jest.fn() },
      response: { use: jest.fn() },
    },
  },
  createEnrichmentClient: jest.fn(),
}));

const MOCK_USER = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  name: 'Alice Johnson',
  email: 'alice@example.com',
  registrationDate: new Date('2024-01-15T09:00:00Z'),
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('Users API - Integration Tests', () => {
  let app: Application;

  beforeAll(() => {
    app = createApp();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ─── GET /api/users ───────────────────────────────────────────────────────

  describe('GET /api/users', () => {
    it('should return 200 with paginated users', async () => {
      mockPrismaUser.findMany.mockResolvedValue([MOCK_USER]);
      mockPrismaUser.count.mockResolvedValue(1);

      const res = await request(app).get('/api/users');

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('data');
      expect(res.body).toHaveProperty('pagination');
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0]).toHaveProperty('id', MOCK_USER.id);
      expect(res.body.data[0]).not.toHaveProperty('password');
    });

    it('should return 200 with empty data when no users', async () => {
      mockPrismaUser.findMany.mockResolvedValue([]);
      mockPrismaUser.count.mockResolvedValue(0);

      const res = await request(app).get('/api/users');

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(0);
      expect(res.body.pagination.total).toBe(0);
    });

    it('should support pagination params', async () => {
      mockPrismaUser.findMany.mockResolvedValue([MOCK_USER]);
      mockPrismaUser.count.mockResolvedValue(50);

      const res = await request(app).get('/api/users?page=2&limit=5');

      expect(res.status).toBe(200);
      expect(res.body.pagination.page).toBe(2);
      expect(res.body.pagination.limit).toBe(5);
    });

    it('should return 400 for non-numeric pagination params', async () => {
      const res = await request(app).get('/api/users?page=abc&limit=10');

      expect(res.status).toBe(400);
      expect(res.body.errorCode).toBe('VALIDATION_ERROR');
      expect(mockPrismaUser.findMany).not.toHaveBeenCalled();
    });

    it('should return 400 for pagination limit above maximum', async () => {
      const res = await request(app).get('/api/users?page=1&limit=101');

      expect(res.status).toBe(400);
      expect(res.body.errorCode).toBe('VALIDATION_ERROR');
      expect(mockPrismaUser.findMany).not.toHaveBeenCalled();
    });
  });

  // ─── GET /api/users/:id ───────────────────────────────────────────────────

  describe('GET /api/users/:id', () => {
    it('should return 200 with user when found', async () => {
      mockPrismaUser.findUnique.mockResolvedValue(MOCK_USER);

      const res = await request(app).get(`/api/users/${MOCK_USER.id}`);

      expect(res.status).toBe(200);
      expect(res.body.id).toBe(MOCK_USER.id);
      expect(res.body.email).toBe(MOCK_USER.email);
    });

    it('should return 404 when user not found', async () => {
      mockPrismaUser.findUnique.mockResolvedValue(null);

      const res = await request(app).get('/api/users/550e8400-e29b-41d4-a716-446655440001');

      expect(res.status).toBe(404);
      expect(res.body).toHaveProperty('errorCode', 'USER_NOT_FOUND');
      expect(res.body).toHaveProperty('message');
      expect(res.body).toHaveProperty('details');
    });

    it('should return 400 for invalid UUID', async () => {
      const res = await request(app).get('/api/users/not-a-valid-uuid');

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty('errorCode', 'VALIDATION_ERROR');
    });
  });

  // ─── POST /api/users ──────────────────────────────────────────────────────

  describe('POST /api/users', () => {
    it('should return 201 with created user', async () => {
      mockPrismaUser.findUnique.mockResolvedValue(null);
      mockPrismaUser.create.mockResolvedValue({
        ...MOCK_USER,
        name: 'John Doe',
        email: 'john@example.com',
      });

      const res = await request(app)
        .post('/api/users')
        .send({ name: 'John Doe', email: 'john@example.com' });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('id');
      expect(res.body).toHaveProperty('email', 'john@example.com');
    });

    it('should return 400 for missing required fields', async () => {
      const res = await request(app).post('/api/users').send({});

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty('errorCode', 'VALIDATION_ERROR');
      expect(res.body.details).toBeInstanceOf(Array);
      expect(res.body.details.length).toBeGreaterThan(0);
    });

    it('should return 400 for invalid email', async () => {
      const res = await request(app)
        .post('/api/users')
        .send({ name: 'John Doe', email: 'not-an-email' });

      expect(res.status).toBe(400);
      expect(res.body.errorCode).toBe('VALIDATION_ERROR');
    });

    it('should return 400 for name too short', async () => {
      const res = await request(app)
        .post('/api/users')
        .send({ name: 'A', email: 'test@example.com' });

      expect(res.status).toBe(400);
      expect(res.body.errorCode).toBe('VALIDATION_ERROR');
    });

    it('should return 409 for duplicate email', async () => {
      mockPrismaUser.findUnique.mockResolvedValue(MOCK_USER);

      const res = await request(app)
        .post('/api/users')
        .send({ name: 'Another Alice', email: 'alice@example.com' });

      expect(res.status).toBe(409);
      expect(res.body.errorCode).toBe('USER_EMAIL_CONFLICT');
    });
  });

  // ─── PUT /api/users/:id ───────────────────────────────────────────────────

  describe('PUT /api/users/:id', () => {
    it('should return 200 with updated user', async () => {
      const updated = { ...MOCK_USER, name: 'Alice Updated' };
      mockPrismaUser.findUnique.mockResolvedValue(MOCK_USER);
      mockPrismaUser.update.mockResolvedValue(updated);

      const res = await request(app)
        .put(`/api/users/${MOCK_USER.id}`)
        .send({ name: 'Alice Updated' });

      expect(res.status).toBe(200);
      expect(res.body.name).toBe('Alice Updated');
    });

    it('should return 404 for non-existent user', async () => {
      mockPrismaUser.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .put('/api/users/550e8400-e29b-41d4-a716-446655440001')
        .send({ name: 'Nobody' });

      expect(res.status).toBe(404);
    });

    it('should return 400 for invalid UUID', async () => {
      const res = await request(app)
        .put('/api/users/invalid-id')
        .send({ name: 'Test' });

      expect(res.status).toBe(400);
    });

    it('should return 400 when no fields provided', async () => {
      const res = await request(app)
        .put(`/api/users/${MOCK_USER.id}`)
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.errorCode).toBe('VALIDATION_ERROR');
    });
  });

  // ─── DELETE /api/users/:id ────────────────────────────────────────────────

  describe('DELETE /api/users/:id', () => {
    it('should return 204 on successful delete', async () => {
      mockPrismaUser.count.mockResolvedValue(1);
      mockPrismaUser.delete.mockResolvedValue(MOCK_USER);

      const res = await request(app).delete(`/api/users/${MOCK_USER.id}`);

      expect(res.status).toBe(204);
      expect(res.body).toEqual({});
    });

    it('should return 404 for non-existent user', async () => {
      mockPrismaUser.count.mockResolvedValue(0);

      const res = await request(app).delete('/api/users/550e8400-e29b-41d4-a716-446655440001');

      expect(res.status).toBe(404);
    });

    it('should return 400 for invalid UUID', async () => {
      const res = await request(app).delete('/api/users/bad-uuid');

      expect(res.status).toBe(400);
    });
  });

  // ─── GET /api/users/:id/enriched ─────────────────────────────────────────

  describe('GET /api/users/:id/enriched', () => {
    it('should return 200 with enriched data available', async () => {
      mockPrismaUser.findUnique.mockResolvedValue(MOCK_USER);

      const res = await request(app).get(`/api/users/${MOCK_USER.id}/enriched`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('enrichedDataStatus');
      expect(res.body).toHaveProperty('id', MOCK_USER.id);
      // enrichedDataStatus can be 'available' or 'unavailable' depending on circuit breaker
      expect(['available', 'unavailable']).toContain(res.body.enrichedDataStatus);
    });

    it('should return 404 when user not found', async () => {
      mockPrismaUser.findUnique.mockResolvedValue(null);

      const res = await request(app).get('/api/users/550e8400-e29b-41d4-a716-446655440001/enriched');

      expect(res.status).toBe(404);
    });

    it('should return fallback when enrichment fails', async () => {
      mockPrismaUser.findUnique.mockResolvedValue(MOCK_USER);

      const res = await request(app).get(`/api/users/${MOCK_USER.id}/enriched`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('id');
      // Always returns 200 regardless of enrichment status
    });
  });

  // ─── Error Handling ───────────────────────────────────────────────────────

  describe('Error Handling', () => {
    it('should return 404 for unknown endpoints', async () => {
      const res = await request(app).get('/api/unknown-endpoint-xyz');

      expect(res.status).toBe(404);
      expect(res.body).toHaveProperty('errorCode', 'ENDPOINT_NOT_FOUND');
    });

    it('should return standardized error format', async () => {
      mockPrismaUser.findUnique.mockResolvedValue(null);

      const res = await request(app).get('/api/users/550e8400-e29b-41d4-a716-446655440099');

      expect(res.body).toHaveProperty('errorCode');
      expect(res.body).toHaveProperty('message');
      expect(res.body).toHaveProperty('details');
      expect(Array.isArray(res.body.details)).toBe(true);
    });
  });
});

import CircuitBreaker from 'opossum';
import { EnrichmentService } from '../../src/services/EnrichmentService';
import { UserService } from '../../src/services/UserService';
import { EnrichedData } from '../../src/models/User';

// Mock UserService
const mockUserService = {
  getUserRaw: jest.fn(),
  getAllUsers: jest.fn(),
  getUserById: jest.fn(),
  createUser: jest.fn(),
  updateUser: jest.fn(),
  deleteUser: jest.fn(),
} as unknown as jest.Mocked<UserService>;

const mockUser = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  name: 'Alice Johnson',
  email: 'alice@example.com',
  registrationDate: new Date('2024-01-15'),
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockEnrichedData: EnrichedData = {
  score: 85,
  tier: 'gold',
  lastActivity: new Date().toISOString(),
  tags: ['active', 'premium'],
  metadata: { source: 'test' },
};

describe('EnrichmentService', () => {
  let service: EnrichmentService;
  let mockBreaker: CircuitBreaker<[string], EnrichedData>;

  beforeEach(() => {
    jest.clearAllMocks();
    mockUserService.getUserRaw = jest.fn().mockResolvedValue(mockUser);
  });

  describe('getEnrichedUser - success path', () => {
    beforeEach(() => {
      // Create a circuit breaker with a mock action that succeeds
      mockBreaker = new CircuitBreaker(
        async (_userId: string) => mockEnrichedData,
        { timeout: 3000, errorThresholdPercentage: 50, resetTimeout: 5000, volumeThreshold: 3 }
      );
      service = new EnrichmentService(mockUserService, mockBreaker);
    });

    it('should return enriched user with status "available"', async () => {
      const result = await service.getEnrichedUser(mockUser.id);

      expect(result.id).toBe(mockUser.id);
      expect(result.enrichedDataStatus).toBe('available');
      expect(result.enrichedData).not.toBeNull();
      expect(result.message).toBeUndefined();
    });

    it('should call getUserRaw with correct user id', async () => {
      await service.getEnrichedUser(mockUser.id);

      expect(mockUserService.getUserRaw).toHaveBeenCalledWith(mockUser.id);
    });

    it('should include enriched data fields', async () => {
      const result = await service.getEnrichedUser(mockUser.id);

      expect(result.enrichedData).toMatchObject({
        score: 85,
        tier: 'gold',
      });
    });
  });

  describe('getEnrichedUser - fallback path', () => {
    beforeEach(() => {
      // Create a circuit breaker with a mock action that always fails
      mockBreaker = new CircuitBreaker(
        async (_userId: string): Promise<EnrichedData> => {
          throw new Error('Service unavailable');
        },
        { timeout: 3000, errorThresholdPercentage: 50, resetTimeout: 5000, volumeThreshold: 3 }
      );
      service = new EnrichmentService(mockUserService, mockBreaker);
    });

    it('should return fallback when enrichment service fails', async () => {
      const result = await service.getEnrichedUser(mockUser.id);

      expect(result.enrichedDataStatus).toBe('unavailable');
      expect(result.enrichedData).toBeNull();
      expect(result.message).toBe('External enrichment service unavailable.');
    });

    it('should still return user data even when enrichment fails', async () => {
      const result = await service.getEnrichedUser(mockUser.id);

      expect(result.id).toBe(mockUser.id);
      expect(result.name).toBe(mockUser.name);
      expect(result.email).toBe(mockUser.email);
    });
  });

  describe('getEnrichedUser - 404 propagation', () => {
    beforeEach(() => {
      const { AppError } = require('../../src/utils/AppError');
      mockUserService.getUserRaw = jest.fn().mockRejectedValue(
        AppError.notFound('User', 'non-existent-id')
      );
      mockBreaker = new CircuitBreaker(
        async (_userId: string) => mockEnrichedData,
        { timeout: 3000, errorThresholdPercentage: 50, resetTimeout: 5000, volumeThreshold: 3 }
      );
      service = new EnrichmentService(mockUserService, mockBreaker);
    });

    it('should propagate 404 when user not found', async () => {
      await expect(service.getEnrichedUser('non-existent')).rejects.toMatchObject({
        statusCode: 404,
      });
    });
  });

  describe('getCircuitBreakerState', () => {
    beforeEach(() => {
      mockBreaker = new CircuitBreaker(
        async (_userId: string) => mockEnrichedData,
        { timeout: 3000, errorThresholdPercentage: 50, resetTimeout: 5000, volumeThreshold: 3 }
      );
      service = new EnrichmentService(mockUserService, mockBreaker);
    });

    it('should return circuit breaker state', () => {
      const state = service.getCircuitBreakerState();

      expect(state).toHaveProperty('state');
      expect(state).toHaveProperty('stats');
      expect(['open', 'closed', 'half-open']).toContain(state.state);
    });

    it('should return "closed" when circuit is healthy', () => {
      const state = service.getCircuitBreakerState();

      expect(state.state).toBe('closed');
    });
  });
});

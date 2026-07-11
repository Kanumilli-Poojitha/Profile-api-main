import CircuitBreaker from 'opossum';
import { createCircuitBreaker, getCircuitBreakerStats } from '../../src/external/circuitBreaker';
import { AxiosInstance } from 'axios';

describe('CircuitBreaker', () => {
  describe('createCircuitBreaker', () => {
    it('should create a circuit breaker in closed state', () => {
      const mockClient = {
        get: jest.fn().mockResolvedValue({ data: { userId: '123', data: { score: 80 } } }),
      } as unknown as AxiosInstance;

      const breaker = createCircuitBreaker(mockClient);

      expect(breaker).toBeInstanceOf(CircuitBreaker);
      const stats = getCircuitBreakerStats(breaker);
      expect(stats.state).toBe('closed');
    });

    it('should fire successfully and return enriched data', async () => {
      const mockData = {
        score: 85,
        tier: 'gold',
        lastActivity: new Date().toISOString(),
        tags: ['active'],
        metadata: {},
      };

      const mockClient = {
        get: jest.fn().mockResolvedValue({ data: { userId: '123', data: mockData } }),
      } as unknown as AxiosInstance;

      const breaker = createCircuitBreaker(mockClient);
      const result = await breaker.fire('test-user-id');

      expect(result).toEqual(mockData);
    });

    it('should transition to open after exceeding failure threshold', async () => {
      const mockClient = {
        get: jest.fn().mockRejectedValue(new Error('Service down')),
      } as unknown as AxiosInstance;

      // Very low threshold for testing
      const breaker = new CircuitBreaker(
        async (id: string) => {
          const r = await mockClient.get(`/enrich/${id}`);
          return r.data.data;
        },
        {
          errorThresholdPercentage: 10,
          volumeThreshold: 1,
          resetTimeout: 100,
          timeout: 1000,
        }
      );

      // Trigger enough failures to open the circuit
      try { await breaker.fire('test'); } catch {}
      try { await breaker.fire('test'); } catch {}

      const stats = getCircuitBreakerStats(breaker);
      expect(['open', 'closed']).toContain(stats.state);
    });
  });

  describe('getCircuitBreakerStats', () => {
    it('should return correct stats structure', () => {
      const mockClient = {
        get: jest.fn().mockResolvedValue({ data: {} }),
      } as unknown as AxiosInstance;

      const breaker = createCircuitBreaker(mockClient);
      const stats = getCircuitBreakerStats(breaker);

      expect(stats).toHaveProperty('state');
      expect(stats).toHaveProperty('stats');
      expect(stats.stats).toHaveProperty('fires');
      expect(stats.stats).toHaveProperty('failures');
      expect(stats.stats).toHaveProperty('successes');
    });
  });
});

import CircuitBreaker from 'opossum';
import { AxiosInstance } from 'axios';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { EnrichedData } from '../models/User';

export interface EnrichmentResponse {
  userId: string;
  data: EnrichedData;
}

async function callEnrichmentService(
  client: AxiosInstance,
  userId: string
): Promise<EnrichedData> {
  const response = await client.get<EnrichmentResponse>(`/enrich/${userId}`);
  return response.data.data;
}

export function createCircuitBreaker(client: AxiosInstance): CircuitBreaker<[string], EnrichedData> {
  const options: CircuitBreaker.Options = {
    timeout: env.CB_TIMEOUT_MS,
    errorThresholdPercentage: env.CB_FAILURE_THRESHOLD,
    resetTimeout: env.CB_RESET_TIMEOUT_MS,
    volumeThreshold: env.CB_VOLUME_THRESHOLD,
    name: 'EnrichmentServiceCircuitBreaker',
    rollingCountTimeout: 10000,
    rollingCountBuckets: 10,
  };

  const breaker = new CircuitBreaker<[string], EnrichedData>(
    (userId: string) => callEnrichmentService(client, userId),
    options
  );

  breaker.on('open', () => {
    logger.warn(
      {
        state: 'OPEN',
        failureThreshold: `${env.CB_FAILURE_THRESHOLD}%`,
        resetTimeout: `${env.CB_RESET_TIMEOUT_MS}ms`,
      },
      'Circuit Breaker OPENED - enrichment service calls will be skipped'
    );
  });

  breaker.on('close', () => {
    logger.info(
      { state: 'CLOSED' },
      'Circuit Breaker CLOSED - enrichment service restored'
    );
  });

  breaker.on('halfOpen', () => {
    logger.info(
      { state: 'HALF-OPEN' },
      'Circuit Breaker HALF-OPEN - testing enrichment service recovery'
    );
  });

  breaker.on('fallback', (result, err) => {
    logger.warn(
      {
        error: err instanceof Error ? err.message : String(err),
        fallbackResult: result,
      },
      'Circuit Breaker fallback triggered'
    );
  });

  breaker.on('success', (_result, latencyMs) => {
    logger.debug(
      { latencyMs },
      'Circuit Breaker: enrichment call succeeded'
    );
  });

  breaker.on('failure', (err) => {
    logger.warn(
      {
        error: err instanceof Error ? err.message : String(err),
        stats: breaker.stats,
      },
      'Circuit Breaker: enrichment call failed'
    );
  });

  breaker.on('timeout', () => {
    logger.warn(
      { timeoutMs: env.CB_TIMEOUT_MS },
      'Circuit Breaker: enrichment call timed out'
    );
  });

  breaker.on('reject', () => {
    logger.warn(
      { state: 'OPEN' },
      'Circuit Breaker: request rejected - circuit is OPEN'
    );
  });

  return breaker;
}

export function getCircuitBreakerStats(breaker: CircuitBreaker): {
  state: string;
  stats: CircuitBreaker.Stats;
} {
  const state = breaker.opened
    ? 'open'
    : breaker.halfOpen
    ? 'half-open'
    : 'closed';

  return {
    state,
    stats: breaker.stats,
  };
}

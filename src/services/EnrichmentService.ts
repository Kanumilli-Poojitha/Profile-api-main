import CircuitBreaker from 'opossum';
import { UserService } from './UserService';
import { EnrichedData } from '../models/User';
import { EnrichedUserResponseDto, toUserResponseDto } from '../dto/UserDto';
import { getCircuitBreakerStats } from '../external/circuitBreaker';
import { logger } from '../config/logger';

export class EnrichmentService {
  constructor(
    private readonly userService: UserService,
    private readonly circuitBreaker: CircuitBreaker<[string], EnrichedData>
  ) {}

  async getEnrichedUser(userId: string): Promise<EnrichedUserResponseDto> {
    logger.info({ userId }, 'EnrichmentService.getEnrichedUser');

    // Always fetch user first (will throw 404 if not found)
    const user = await this.userService.getUserRaw(userId);
    const baseDto = toUserResponseDto(user);

    try {
      // Attempt to call enrichment service via circuit breaker
      const enrichedData = await this.circuitBreaker.fire(userId);

      logger.info({ userId }, 'Enrichment data retrieved successfully');

      return {
        ...baseDto,
        enrichedData,
        enrichedDataStatus: 'available',
      };
    } catch (error) {
      // Log the reason for unavailability
      const { state } = getCircuitBreakerStats(this.circuitBreaker);

      if (state === 'open') {
        logger.warn(
          { userId, circuitState: 'open' },
          'Circuit breaker is OPEN - returning fallback enriched profile'
        );
      } else {
        logger.warn(
          {
            userId,
            error: error instanceof Error ? error.message : String(error),
            circuitState: state,
          },
          'Enrichment service unavailable - returning fallback profile'
        );
      }

      // Fallback: never fail the entire request
      return {
        ...baseDto,
        enrichedData: null,
        enrichedDataStatus: 'unavailable',
        message: 'External enrichment service unavailable.',
      };
    }
  }

  getCircuitBreakerState(): { state: string; stats: CircuitBreaker.Stats } {
    return getCircuitBreakerStats(this.circuitBreaker);
  }
}

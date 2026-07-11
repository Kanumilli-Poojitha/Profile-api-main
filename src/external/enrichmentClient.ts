import axios, { AxiosInstance, AxiosError } from 'axios';
import * as rax from "retry-axios";
import { env } from '../config/env';
import { logger } from '../config/logger';

// Determine if an error is a transient failure worth retrying
function isTransientError(error: AxiosError): boolean {
  if (!error.response) {
    // Network error - always retry
    return true;
  }
  const status = error.response.status;
  // Retry on 429 (rate limit), 500, 502, 503, 504
  return [429, 500, 502, 503, 504].includes(status);
}

export function createEnrichmentClient(): AxiosInstance {
  const instance = axios.create({
    baseURL: env.ENRICHMENT_SERVICE_URL,
    timeout: env.ENRICHMENT_TIMEOUT_MS,
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'X-Request-Source': 'user-profile-api',
    },
  });

  // Attach retry-axios interceptor
  instance.defaults.raxConfig = {
    instance,
    retry: env.RETRY_MAX_ATTEMPTS,
    retryDelay: env.RETRY_BASE_DELAY_MS,
    maxRetryDelay: env.RETRY_MAX_DELAY_MS,
    backoffType: 'exponential',
    httpMethodsToRetry: ['GET', 'HEAD', 'OPTIONS'],
    statusCodesToRetry: [[429, 429], [500, 504]],
    onRetryAttempt: (err: AxiosError) => {
      const config = rax.getConfig(err);
      const attempt = config?.currentRetryAttempt ?? 0;
      const delay = env.RETRY_BASE_DELAY_MS * Math.pow(2, attempt - 1);

      logger.warn(
        {
          attempt,
          maxAttempts: env.RETRY_MAX_ATTEMPTS,
          delayMs: delay,
          status: err.response?.status,
          url: err.config?.url,
          message: err.message,
        },
        `Retry attempt ${attempt}/${env.RETRY_MAX_ATTEMPTS} for enrichment service`
      );
    },
    shouldRetry: (err: AxiosError) => {
      const config = rax.getConfig(err);
      const currentAttempt = config?.currentRetryAttempt ?? 0;

      if (currentAttempt >= env.RETRY_MAX_ATTEMPTS) {
        return false;
      }

      return isTransientError(err);
    },
  };

  rax.attach(instance);

  // Request interceptor for logging
  instance.interceptors.request.use(
    (config) => {
      logger.debug(
        {
          method: config.method?.toUpperCase(),
          url: `${config.baseURL}${config.url}`,
        },
        'Enrichment service request'
      );
      return config;
    },
    (error) => {
      logger.error({ error }, 'Enrichment service request error');
      return Promise.reject(error);
    }
  );

  // Response interceptor for logging
  instance.interceptors.response.use(
    (response) => {
      logger.debug(
        {
          status: response.status,
          url: response.config.url,
        },
        'Enrichment service response received'
      );
      return response;
    },
    (error: AxiosError) => {
      logger.warn(
        {
          status: error.response?.status,
          url: error.config?.url,
          message: error.message,
        },
        'Enrichment service error response'
      );
      return Promise.reject(error);
    }
  );

  return instance;
}

export const enrichmentClient = createEnrichmentClient();

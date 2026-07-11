// jest.setup.ts - Global test setup
import dotenv from 'dotenv';

dotenv.config({ path: '.env.test' });

// Silence pino logger during tests
process.env.LOG_LEVEL = 'silent';
process.env.NODE_ENV = 'test';
process.env.PORT = '3001';
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || 'mysql://user:password@localhost:3307/userprofiledb_test';
process.env.ENRICHMENT_SERVICE_URL = 'http://localhost:4001';
process.env.CB_FAILURE_THRESHOLD = '50';
process.env.CB_RESET_TIMEOUT_MS = '5000';
process.env.CB_HALF_OPEN_SUCCESS_THRESHOLD = '1';
process.env.CB_TIMEOUT_MS = '3000';
process.env.CB_VOLUME_THRESHOLD = '3';
process.env.RETRY_MAX_ATTEMPTS = '2';
process.env.RETRY_BASE_DELAY_MS = '100';
process.env.RETRY_MAX_DELAY_MS = '500';

import express, { Request, Response, NextFunction } from 'express';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(express.json());

const PORT = parseInt(process.env.MOCK_SERVICE_PORT || '4000', 10);
const FAILURE_RATE = parseFloat(process.env.MOCK_FAILURE_RATE || '0.3');
const DELAY_MS = parseInt(process.env.MOCK_DELAY_MS || '200', 10);

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function shouldFail(): boolean {
  return Math.random() < FAILURE_RATE;
}

function randomErrorStatus(): number {
  return Math.random() > 0.5 ? 500 : 503;
}

function generateEnrichmentData(userId: string) {
  const hash = userId.charCodeAt(0) + userId.charCodeAt(userId.length - 1);
  const tiers = ['bronze', 'silver', 'gold', 'platinum'] as const;
  const tier = tiers[hash % 4];
  const score = Math.round((hash % 100) + Math.random() * 10);
  const tags = ['active', 'premium', 'verified', 'trusted', 'vip'].slice(
    0,
    (hash % 3) + 1
  );

  return {
    score,
    tier,
    lastActivity: new Date(
      Date.now() - (hash % 7) * 24 * 60 * 60 * 1000
    ).toISOString(),
    tags,
    metadata: {
      source: 'mock-enrichment-service',
      generatedAt: new Date().toISOString(),
      version: '1.0.0',
    },
  };
}

app.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'healthy',
    service: 'mock-enrichment-service',
    timestamp: new Date().toISOString(),
    config: {
      failureRate: FAILURE_RATE,
      delayMs: DELAY_MS,
    },
  });
});

app.get('/enrich/:id', async (req: Request, res: Response) => {
  // Ensure id is always a string
  const id = Array.isArray(req.params.id)
    ? req.params.id[0]
    : (req.params.id as string);

  if (DELAY_MS > 0) {
    await sleep(DELAY_MS + Math.random() * 100);
  }

  if (shouldFail()) {
    const errorStatus = randomErrorStatus();
    console.log(
      `[${new Date().toISOString()}] FAIL enrich/${id} -> ${errorStatus}`
    );

    return res.status(errorStatus).json({
      error:
        errorStatus === 503
          ? 'Service Temporarily Unavailable'
          : 'Internal Server Error',
      message: `Mock service simulated error ${errorStatus} for user ${id}`,
      timestamp: new Date().toISOString(),
    });
  }

  const data = generateEnrichmentData(id);

  console.log(
    `[${new Date().toISOString()}] SUCCESS enrich/${id} -> tier=${data.tier}`
  );

  return res.json({
    userId: id,
    data,
    timestamp: new Date().toISOString(),
  });
});

app.use(
  (
    err: Error,
    _req: Request,
    res: Response,
    _next: NextFunction
  ) => {
    console.error('[Mock Service Error]', err.message);

    res.status(500).json({
      error: 'Internal mock service error',
      message: err.message,
    });
  }
);

app.listen(PORT, () => {
  console.log(
    `[${new Date().toISOString()}] Mock Enrichment Service running on port ${PORT}`
  );
  console.log(`Failure Rate: ${(FAILURE_RATE * 100).toFixed(0)}%`);
  console.log(`Artificial Delay: ${DELAY_MS}ms`);
});

export default app;
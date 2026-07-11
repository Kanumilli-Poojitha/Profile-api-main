import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/AppError';
import { logger } from '../config/logger';

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  // If it's a known operational error
  if (err instanceof AppError) {
    logger.warn(
      {
        errorCode: err.errorCode,
        statusCode: err.statusCode,
        message: err.message,
        details: err.details,
        url: req.url,
        method: req.method,
      },
      `Operational error: ${err.errorCode}`
    );

    res.status(err.statusCode).json({
      errorCode: err.errorCode,
      message: err.message,
      details: err.details,
    });
    return;
  }

  // Handle Prisma known errors
  if (err.constructor.name === 'PrismaClientKnownRequestError') {
    const prismaErr = err as Error & { code?: string; meta?: Record<string, unknown> };

    if (prismaErr.code === 'P2002') {
      // Unique constraint violation
      res.status(409).json({
        errorCode: 'DUPLICATE_ENTRY',
        message: 'A record with this value already exists.',
        details: [],
      });
      return;
    }

    if (prismaErr.code === 'P2025') {
      // Record not found
      res.status(404).json({
        errorCode: 'RECORD_NOT_FOUND',
        message: 'The requested record was not found.',
        details: [],
      });
      return;
    }
  }

  // Unknown / programmer error
  logger.error(
    {
      error: err.message,
      stack: process.env.NODE_ENV !== 'production' ? err.stack : undefined,
      url: req.url,
      method: req.method,
    },
    'Unexpected error occurred'
  );

  // Never expose stack traces in production
  res.status(500).json({
    errorCode: 'INTERNAL_SERVER_ERROR',
    message: 'An internal server error occurred. Please try again later.',
    details: [],
  });
}

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(
    new AppError(
      `The requested endpoint '${req.method} ${req.url}' was not found.`,
      404,
      'ENDPOINT_NOT_FOUND'
    )
  );
}

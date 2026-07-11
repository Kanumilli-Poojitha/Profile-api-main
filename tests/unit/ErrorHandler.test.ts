import { errorHandler, notFoundHandler } from '../../src/middleware/errorHandler';
import { AppError } from '../../src/utils/AppError';
import { Request, Response } from 'express';

describe('ErrorHandler Middleware', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let nextFunction: jest.Mock;

  beforeEach(() => {
    mockRequest = { url: '/test', method: 'GET' };
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    nextFunction = jest.fn();
  });

  it('should handle AppError and return custom status and message', () => {
    const appError = new AppError('Operational error occurred', 400, 'TEST_CODE', [{ message: 'detail' }]);

    errorHandler(appError, mockRequest as Request, mockResponse as Response, nextFunction);

    expect(mockResponse.status).toHaveBeenCalledWith(400);
    expect(mockResponse.json).toHaveBeenCalledWith({
      errorCode: 'TEST_CODE',
      message: 'Operational error occurred',
      details: [{ message: 'detail' }],
    });
  });

  it('should handle Prisma P2002 conflict error', () => {
    class PrismaClientKnownRequestError extends Error {
      code = 'P2002';
      meta = {};
    }
    const prismaError = new PrismaClientKnownRequestError('Prisma error');

    errorHandler(prismaError, mockRequest as Request, mockResponse as Response, nextFunction);

    expect(mockResponse.status).toHaveBeenCalledWith(409);
    expect(mockResponse.json).toHaveBeenCalledWith({
      errorCode: 'DUPLICATE_ENTRY',
      message: 'A record with this value already exists.',
      details: [],
    });
  });

  it('should handle Prisma P2025 not found error', () => {
    class PrismaClientKnownRequestError extends Error {
      code = 'P2025';
      meta = {};
    }
    const prismaError = new PrismaClientKnownRequestError('Prisma error');

    errorHandler(prismaError, mockRequest as Request, mockResponse as Response, nextFunction);

    expect(mockResponse.status).toHaveBeenCalledWith(404);
    expect(mockResponse.json).toHaveBeenCalledWith({
      errorCode: 'RECORD_NOT_FOUND',
      message: 'The requested record was not found.',
      details: [],
    });
  });

  it('should handle generic unknown errors in production/development', () => {
    const genericError = new Error('Database crash');

    errorHandler(genericError, mockRequest as Request, mockResponse as Response, nextFunction);

    expect(mockResponse.status).toHaveBeenCalledWith(500);
    expect(mockResponse.json).toHaveBeenCalledWith({
      errorCode: 'INTERNAL_SERVER_ERROR',
      message: 'An internal server error occurred. Please try again later.',
      details: [],
    });
  });

  it('should forward to next with AppError in notFoundHandler', () => {
    notFoundHandler(mockRequest as Request, mockResponse as Response, nextFunction);

    expect(nextFunction).toHaveBeenCalledTimes(1);
    expect(nextFunction.mock.calls[0][0]).toBeInstanceOf(AppError);
    expect(nextFunction.mock.calls[0][0].statusCode).toBe(404);
  });
});

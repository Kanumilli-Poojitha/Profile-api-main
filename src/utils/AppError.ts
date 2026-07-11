export type ErrorDetail = {
  field?: string;
  message: string;
};

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly errorCode: string;
  public readonly details: ErrorDetail[];
  public readonly isOperational: boolean;

  constructor(
    message: string,
    statusCode: number,
    errorCode: string,
    details: ErrorDetail[] = [],
    isOperational = true
  ) {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.details = details;
    this.isOperational = isOperational;
    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace(this, this.constructor);
  }

  toJSON() {
    return {
      errorCode: this.errorCode,
      message: this.message,
      details: this.details,
    };
  }

  // Factory methods for common errors
  static notFound(resource: string, id?: string): AppError {
    return new AppError(
      id ? `${resource} with ID '${id}' was not found.` : `${resource} was not found.`,
      404,
      `${resource.toUpperCase().replace(' ', '_')}_NOT_FOUND`
    );
  }

  static conflict(message: string, errorCode = 'CONFLICT'): AppError {
    return new AppError(message, 409, errorCode);
  }

  static badRequest(message: string, details: ErrorDetail[] = []): AppError {
    return new AppError(message, 400, 'BAD_REQUEST', details);
  }

  static validationError(details: ErrorDetail[]): AppError {
    return new AppError('Validation failed. Please check the provided data.', 400, 'VALIDATION_ERROR', details);
  }

  static serviceUnavailable(message: string): AppError {
    return new AppError(message, 503, 'SERVICE_UNAVAILABLE');
  }

  static internal(message = 'An internal server error occurred.'): AppError {
    return new AppError(message, 500, 'INTERNAL_SERVER_ERROR', [], false);
  }
}

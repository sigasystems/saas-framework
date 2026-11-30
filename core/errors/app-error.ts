export type ErrorCode =
  | "BAD_REQUEST"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "VALIDATION_ERROR"
  | "RATE_LIMITED"
  | "INTERNAL_ERROR";

export type AppErrorOptions = {
  code: ErrorCode;
  statusCode: number;
  message: string;
  details?: unknown;
  cause?: unknown;
  isOperational?: boolean;
};

export type PublicError = {
  code: ErrorCode;
  message: string;
  details?: unknown;
};

/**
 * Framework-free application error carrying a typed code, HTTP status,
 * optional validation/context details, and operational flag.
 */
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly statusCode: number;
  readonly details?: unknown;
  readonly isOperational: boolean;

  constructor({
    code,
    statusCode,
    message,
    details,
    cause,
    isOperational = true,
  }: AppErrorOptions) {
    super(message, cause !== undefined ? { cause } : undefined);
    this.name = "AppError";
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = isOperational;
  }

  static badRequest(message = "Bad request", details?: unknown) {
    return new AppError({
      code: "BAD_REQUEST",
      statusCode: 400,
      message,
      details,
    });
  }

  static validation(message = "Validation failed", details?: unknown) {
    return new AppError({
      code: "VALIDATION_ERROR",
      statusCode: 400,
      message,
      details,
    });
  }

  static unauthorized(message = "Authentication required") {
    return new AppError({
      code: "UNAUTHORIZED",
      statusCode: 401,
      message,
    });
  }

  static forbidden(message = "You do not have permission to perform this action") {
    return new AppError({
      code: "FORBIDDEN",
      statusCode: 403,
      message,
    });
  }

  static notFound(message = "Resource not found") {
    return new AppError({
      code: "NOT_FOUND",
      statusCode: 404,
      message,
    });
  }

  static conflict(message = "Resource already exists") {
    return new AppError({
      code: "CONFLICT",
      statusCode: 409,
      message,
    });
  }

  static rateLimited(message = "Too many requests. Please try again later.") {
    return new AppError({
      code: "RATE_LIMITED",
      statusCode: 429,
      message,
    });
  }

  static internal(message = "Internal server error", cause?: unknown) {
    return new AppError({
      code: "INTERNAL_ERROR",
      statusCode: 500,
      message,
      cause,
      isOperational: false,
    });
  }
}

/** Normalize unknown thrown values into an `AppError`. */
export function normalizeError(error: unknown): AppError {
  if (error instanceof AppError) {
    return error;
  }

  if (error instanceof Error) {
    return AppError.internal(error.message, error);
  }

  return AppError.internal("Unexpected error", error);
}

/**
 * Convert an error into a safe client-facing payload without leaking
 * internal messages or stack traces for unexpected failures.
 */
export function toPublicError(error: unknown): {
  statusCode: number;
  body: PublicError;
} {
  const normalized = normalizeError(error);

  if (!normalized.isOperational) {
    return {
      statusCode: 500,
      body: {
        code: "INTERNAL_ERROR",
        message: "Something went wrong. Please try again.",
      },
    };
  }

  return {
    statusCode: normalized.statusCode,
    body: {
      code: normalized.code,
      message: normalized.message,
      ...(normalized.details !== undefined ? { details: normalized.details } : {}),
    },
  };
}

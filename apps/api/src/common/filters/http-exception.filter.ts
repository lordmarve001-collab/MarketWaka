import type { ErrorCode } from "@marketwaka/shared";
import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from "@nestjs/common";
import type { Request, Response } from "express";

import { captureApiException } from "../../observability/sentry";

interface ErrorShape {
  code: ErrorCode;
  message: string;
  request_id: string;
  details: unknown[];
}

interface RequestLoggerLike {
  error: (object: Record<string, unknown>, message?: string) => void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function codeForStatus(status: number): ErrorCode {
  switch (status) {
    case 400:
    case 422:
      return "VALIDATION_FAILED";
    case 401:
      return "UNAUTHENTICATED";
    case 403:
      return "FORBIDDEN";
    case 404:
      return "NOT_FOUND";
    case 409:
      return "CONFLICT";
    case 429:
      return "RATE_LIMITED";
    case 503:
      return "DEPENDENCY_UNAVAILABLE";
    default:
      return "INTERNAL_ERROR";
  }
}

function resolveRequestId(request: Request): string {
  const record = request as unknown as Record<string, unknown>;
  if (typeof record["id"] === "string" && record["id"].length > 0) {
    return record["id"];
  }
  const header = request.headers["x-request-id"];
  const value = Array.isArray(header) ? header.at(0) : header;
  if (typeof value === "string" && value.length > 0) {
    return value;
  }
  return "unknown";
}

function resolveRequestLogger(request: Request): RequestLoggerLike | undefined {
  const record = request as unknown as Record<string, unknown>;
  const candidate = record["log"];
  if (isRecord(candidate) && typeof candidate["error"] === "function") {
    return candidate as unknown as RequestLoggerLike;
  }
  return undefined;
}

/**
 * Global error shape (Section 5):
 * `{ error: { code, message, request_id, details } }` using the stable code
 * set. 5xx and unknown errors always surface as INTERNAL_ERROR with a
 * generic message; stack traces and internals never reach the body.
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const response = http.getResponse<Response>();
    const request = http.getRequest<Request>();
    const requestId = resolveRequestId(request);

    let status = 500;
    let code: ErrorCode = "INTERNAL_ERROR";
    let message = "Internal server error";
    let details: unknown[] = [];

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body: unknown = exception.getResponse();
      if (typeof body === "string") {
        message = body;
      } else if (isRecord(body)) {
        const bodyMessage = body["message"];
        if (typeof bodyMessage === "string") {
          message = bodyMessage;
        } else if (Array.isArray(bodyMessage)) {
          message = "Validation failed";
          details = bodyMessage;
        }
        const bodyDetails = body["details"];
        if (Array.isArray(bodyDetails)) {
          details = bodyDetails;
        }
      }
      if (status >= 500) {
        code = "INTERNAL_ERROR";
        message = "Internal server error";
        details = [];
      } else {
        code = codeForStatus(status);
      }
    }

    if (status >= 500) {
      captureApiException(exception);
    }

    const logger = resolveRequestLogger(request);
    if (logger !== undefined) {
      logger.error(
        {
          statusCode: status,
          code,
          requestId,
          ...(exception instanceof Error ? { err: exception } : {}),
        },
        message,
      );
    }

    const error: ErrorShape = { code, message, request_id: requestId, details };
    response.status(status).json({ error });
  }
}

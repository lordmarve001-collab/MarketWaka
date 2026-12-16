import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from "@nestjs/common";
import type { Request, Response } from "express";

import { captureApiException } from "../../observability/sentry";

interface ErrorShape {
  code: string;
  message: string;
  requestId: string;
  details?: unknown;
}

interface RequestLoggerLike {
  error: (object: Record<string, unknown>, message?: string) => void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function codeForStatus(status: number): string {
  switch (status) {
    case 400:
      return "VALIDATION_ERROR";
    case 401:
      return "UNAUTHORIZED";
    case 403:
      return "FORBIDDEN";
    case 404:
      return "NOT_FOUND";
    case 409:
      return "CONFLICT";
    case 422:
      return "UNPROCESSABLE_ENTITY";
    default:
      return `HTTP_${status}`;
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
 * `{ error: { code, message, requestId, details? } }`.
 *
 * 5xx and unknown errors always surface as INTERNAL_ERROR with a generic
 * message and the request id; stack traces and internals never reach the
 * response body.
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const response = http.getResponse<Response>();
    const request = http.getRequest<Request>();
    const requestId = resolveRequestId(request);

    let status = 500;
    let code = "INTERNAL_ERROR";
    let message = "Internal server error";
    let details: unknown;
    let includeDetails = false;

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
          details = bodyMessage.filter((item): item is string => typeof item === "string");
          includeDetails = true;
        }
        const bodyDetails = body["details"];
        if (bodyDetails !== undefined) {
          details = bodyDetails;
          includeDetails = true;
        }
      }
      if (status >= 500) {
        code = "INTERNAL_ERROR";
        message = "Internal server error";
        includeDetails = false;
        details = undefined;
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

    const error: ErrorShape = includeDetails
      ? { code, message, requestId, details }
      : { code, message, requestId };
    response.status(status).json({ error });
  }
}

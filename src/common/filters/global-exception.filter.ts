import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

import { AppConstants } from '../constants/app.constants';
import { ErrorResponseDto } from '../response/error-response';

type NestExceptionBody = {
  message?: string | string[];
  error?: string;
  errorCode?: string;
  statusCode?: number;
  details?: unknown;
};

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    const path = request.originalUrl ?? request.url;

    const correlationId =
      request.headers[AppConstants.CORRELATION_ID_HEADER]?.toString() ??
      'UNKNOWN';

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let errorCode = 'INTERNAL_SERVER_ERROR';
    let details: unknown;

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();

      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
        errorCode = `HTTP_${statusCode}`;
      } else {
        const body = exceptionResponse as NestExceptionBody;

        message = this.normalizeMessage(body.message ?? exception.message);
        errorCode =
          body.errorCode ?? this.defaultErrorCode(statusCode, body.error);
        details = body.details ?? body;
      }
    } else if (exception instanceof Error) {
      message =
        process.env.NODE_ENV === 'production'
          ? 'Internal server error'
          : exception.message;

      details =
        process.env.NODE_ENV === 'production' ? undefined : exception.stack;
    }

    const errorResponse: ErrorResponseDto = {
      success: false,
      message,
      errorCode,
      statusCode,
      timestamp: new Date().toISOString(),
      path,
      correlationId,
      details: process.env.NODE_ENV === 'production' ? undefined : details,
    };

    this.logger.error(
      `REQUEST_FAILED method=${request.method} path=${path} status=${statusCode} errorCode=${errorCode} correlationId=${correlationId}`,
      exception instanceof Error ? exception.stack : String(exception),
    );

    response.status(statusCode).json(errorResponse);
  }

  private normalizeMessage(message: string | string[]): string {
    if (Array.isArray(message)) {
      return message.join(', ');
    }

    return message;
  }

  private defaultErrorCode(statusCode: number, nestError?: string): string {
    if (statusCode === Number(HttpStatus.BAD_REQUEST)) return 'BAD_REQUEST';
    if (statusCode === Number(HttpStatus.UNAUTHORIZED)) return 'UNAUTHORIZED';
    if (statusCode === Number(HttpStatus.FORBIDDEN)) return 'FORBIDDEN';
    if (statusCode === Number(HttpStatus.NOT_FOUND)) return 'NOT_FOUND';
    if (statusCode === Number(HttpStatus.CONFLICT)) return 'CONFLICT';
    if (statusCode === Number(HttpStatus.INTERNAL_SERVER_ERROR)) {
      return 'INTERNAL_SERVER_ERROR';
    }

    return nestError
      ? nestError.toUpperCase().replaceAll(' ', '_')
      : `HTTP_${statusCode}`;
  }
}

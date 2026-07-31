import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

import { AppConstants } from '../constants/app.constants';

@Injectable()
export class RequestLoggingMiddleware implements NestMiddleware {
  private readonly logger = new Logger(RequestLoggingMiddleware.name);

  use(request: Request, response: Response, next: NextFunction): void {
    const startedAt = process.hrtime.bigint();
    const correlationId =
      request.headers[AppConstants.CORRELATION_ID_HEADER]?.toString() ??
      'UNKNOWN';

    response.once('finish', () => {
      const elapsedNs = process.hrtime.bigint() - startedAt;
      const durationMs = Number(elapsedNs) / 1_000_000;

      this.logger.log({
        message: 'HTTP request completed',
        event: { action: 'http_request', duration_ms: durationMs },
        http: {
          request: { method: request.method },
          response: { status_code: response.statusCode },
        },
        url: { path: request.originalUrl ?? request.url },
        correlation_id: correlationId,
      });
    });

    next();
  }
}

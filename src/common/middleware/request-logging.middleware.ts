import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

import { AppConstants } from '../constants/app.constants';

@Injectable()
export class RequestLoggingMiddleware implements NestMiddleware {
  private readonly logger = new Logger(RequestLoggingMiddleware.name);

  use(request: Request, response: Response, next: NextFunction): void {
    const startedAt = Date.now();

    const correlationId =
      request.headers[AppConstants.CORRELATION_ID_HEADER]?.toString() ??
      'UNKNOWN';

    response.on('finish', () => {
      const durationMs = Date.now() - startedAt;

      this.logger.log(
        `HTTP_REQUEST method=${request.method} path=${request.originalUrl} status=${response.statusCode} durationMs=${durationMs} correlationId=${correlationId}`,
      );
    });

    next();
  }
}
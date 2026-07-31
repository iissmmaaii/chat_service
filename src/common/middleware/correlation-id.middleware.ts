import { Injectable, NestMiddleware } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { Request, Response, NextFunction } from 'express';

import { AppConstants } from '../constants/app.constants';
import { correlationContext } from '../logging/correlation-context';

@Injectable()
export class CorrelationIdMiddleware implements NestMiddleware {
  use(request: Request, response: Response, next: NextFunction): void {
    const incomingCorrelationId =
      request.headers[AppConstants.CORRELATION_ID_HEADER]?.toString().trim();

    const correlationId = incomingCorrelationId || randomUUID();

    request.headers[AppConstants.CORRELATION_ID_HEADER] = correlationId;
    response.setHeader(AppConstants.CORRELATION_ID_HEADER, correlationId);

    correlationContext.run({ correlationId }, next);
  }
}

import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';

import { AppConstants } from '../../../common/constants/app.constants';
import { CurrentUser } from '../application/current-user';

@Injectable()
export class GatewayAuthGuard implements CanActivate {
  constructor(private readonly configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: CurrentUser }>();

    const expectedSecret = this.configService.get<string>(
      'GATEWAY_INTERNAL_SECRET',
    );

    if (expectedSecret) {
      const incomingSecret =
        request.headers[
          AppConstants.INTERNAL_GATEWAY_SECRET_HEADER
        ]?.toString();

      if (incomingSecret !== expectedSecret) {
        throw new UnauthorizedException({
          message: 'Request is not from trusted API Gateway',
          errorCode: 'UNTRUSTED_GATEWAY_REQUEST',
        });
      }
    }

    const userId = request.headers[AppConstants.USER_ID_HEADER]?.toString();

    if (!userId) {
      throw new UnauthorizedException({
        message: 'Missing authenticated user header',
        errorCode: 'AUTH_USER_HEADER_MISSING',
      });
    }

    request.user = {
      userId,
      role: request.headers[AppConstants.USER_ROLE_HEADER]?.toString(),
      email: request.headers[AppConstants.USER_EMAIL_HEADER]?.toString(),
    };

    return true;
  }
}

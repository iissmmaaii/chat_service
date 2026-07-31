import { Injectable, UnauthorizedException } from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';

import { CurrentUser } from '../application/current-user';

type JwtPayload = {
  sub?: string;
  userId?: string;
  role?: string;
  email?: string;
};

@Injectable()
export class JwtUserResolver {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async resolve(token: string): Promise<CurrentUser> {
    if (!token || token.trim().length === 0) {
      throw new UnauthorizedException({
        message: 'Missing socket token',
        errorCode: 'SOCKET_TOKEN_MISSING',
      });
    }

    try {
      const algorithm =
        this.configService.get<string>('JWT_ALGORITHM') ?? 'HS256';

      const secret = this.configService.getOrThrow<string>('JWT_SECRET');

      const payload = await this.jwtService.verifyAsync<JwtPayload>(
        token.trim(),
        {
          secret,
          algorithms: [algorithm as never],
        },
      );

      const userId = payload.userId ?? payload.sub;

      if (!userId) {
        throw new UnauthorizedException({
          message: 'JWT does not contain userId or sub',
          errorCode: 'JWT_USER_ID_MISSING',
        });
      }

      return {
        userId,
        role: payload.role,
        email: payload.email,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      throw new UnauthorizedException({
        message: `Invalid socket token: ${message}`,
        errorCode: 'SOCKET_TOKEN_INVALID',
      });
    }
  }
}

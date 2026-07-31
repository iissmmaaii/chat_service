import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';

import { GatewayAuthGuard } from './infrastructure/gateway-auth.guard';
import { JwtUserResolver } from './infrastructure/jwt-user.resolver';

@Module({
  imports: [JwtModule.register({})],
  providers: [GatewayAuthGuard, JwtUserResolver],
  exports: [GatewayAuthGuard, JwtUserResolver],
})
export class AuthModule {}

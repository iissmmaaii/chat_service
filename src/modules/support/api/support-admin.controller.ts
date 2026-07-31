import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';

import { AppConstants } from '../../../common/constants/app.constants';
import { ApiResponseDto } from '../../../common/response/api-response';
import { GatewayAuthGuard } from '../../auth/infrastructure/gateway-auth.guard';
import {
  AdminUserResolverService,
  ResolvedAdminProfile,
  ResolvedAdminUser,
} from '../infrastructure/identity/admin-user-resolver.service';

@ApiTags('Support Admin')
@ApiBearerAuth('JWT')
@UseGuards(GatewayAuthGuard)
@Controller({ path: 'support/admin', version: '1' })
export class SupportAdminController {
  constructor(
    private readonly adminUserResolverService: AdminUserResolverService,
  ) {}

  @Get('identity')
  @ApiOperation({
    summary: 'Resolve support admin userId dynamically from fixed admin email',
  })
  async getAdminIdentity(
    @Req() request: Request,
  ): Promise<ApiResponseDto<ResolvedAdminUser>> {
    const admin = await this.adminUserResolverService.resolveSupportAdmin();
    return ApiResponseDto.success(
      admin,
      'Support admin identity resolved successfully',
      request.originalUrl,
      this.getCorrelationId(request),
    );
  }

  @Get('mobile-user')
  @ApiOperation({
    summary:
      'Resolve the support admin mobile-account user from IAM user_accounts by email',
  })
  async getAdminMobileUser(
    @Req() request: Request,
  ): Promise<ApiResponseDto<ResolvedAdminUser>> {
    const admin = await this.adminUserResolverService.resolveSupportAdmin();
    return ApiResponseDto.success(
      admin,
      'Support admin mobile user resolved from IAM user_accounts',
      request.originalUrl,
      this.getCorrelationId(request),
    );
  }

  @Get('profile')
  @ApiOperation({
    summary: 'Resolve support admin identity and Account Service balances',
  })
  async getAdminProfile(
    @Req() request: Request,
  ): Promise<ApiResponseDto<ResolvedAdminProfile>> {
    const profile = await this.adminUserResolverService.getAdminProfile();
    return ApiResponseDto.success(
      profile,
      'Support admin profile retrieved successfully',
      request.originalUrl,
      this.getCorrelationId(request),
    );
  }

  private getCorrelationId(request: Request): string {
    return (
      request.headers[AppConstants.CORRELATION_ID_HEADER]?.toString() ??
      'UNKNOWN'
    );
  }
}

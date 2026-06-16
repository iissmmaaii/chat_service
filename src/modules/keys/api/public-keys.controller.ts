import {
  Controller,
  Get,
  Param,
  Req,
  UseGuards,
} from '@nestjs/common';

import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';

import type { Request } from 'express';

import { AppConstants } from '../../../common/constants/app.constants';
import { ApiResponseDto } from '../../../common/response/api-response';
import { GatewayAuthGuard } from '../../auth/infrastructure/gateway-auth.guard';
import { GetUserPublicKeyByIdQuery } from '../application/queries/get-user-public-key-by-id.query';
import { GetUserPublicKeysQuery } from '../application/queries/get-user-public-keys.query';
import { GetUserPublicKeyByIdUseCase } from '../application/use-cases/get-user-public-key-by-id.usecase';
import { GetUserPublicKeysUseCase } from '../application/use-cases/get-user-public-keys.usecase';
import { PublicKeyResponseDto } from './dto/public-key-response.dto';

@ApiTags('Public Keys')
@ApiBearerAuth('JWT')
@UseGuards(GatewayAuthGuard)
@Controller({
  path: 'users',
  version: '1',
})
export class PublicKeysController {
  constructor(
    private readonly getUserPublicKeysUseCase:
      GetUserPublicKeysUseCase,

    private readonly getUserPublicKeyByIdUseCase:
      GetUserPublicKeyByIdUseCase,
  ) {}

  @Get(':userId/public-keys')
  @ApiOperation({
    summary: 'Get active public keys for a user',
  })
  @ApiParam({
    name: 'userId',
  })
  async getUserPublicKeys(
    @Param('userId') userId: string,
    @Req() request: Request,
  ): Promise<ApiResponseDto<PublicKeyResponseDto[]>> {
    const keys =
      await this.getUserPublicKeysUseCase.execute(
        new GetUserPublicKeysQuery(userId),
      );

    return ApiResponseDto.success(
      keys.map(PublicKeyResponseDto.fromDomain),
      'Public keys retrieved successfully',
      request.originalUrl,
      this.getCorrelationId(request),
    );
  }

  @Get(':userId/public-keys/:keyId')
  @ApiOperation({
    summary: 'Get active public key by userId and keyId',
  })
  @ApiParam({
    name: 'userId',
  })
  @ApiParam({
    name: 'keyId',
  })
  async getUserPublicKeyByKeyId(
    @Param('userId') userId: string,
    @Param('keyId') keyId: string,
    @Req() request: Request,
  ): Promise<ApiResponseDto<PublicKeyResponseDto>> {
    const key =
      await this.getUserPublicKeyByIdUseCase.execute(
        new GetUserPublicKeyByIdQuery(
          userId,
          keyId,
        ),
      );

    return ApiResponseDto.success(
      PublicKeyResponseDto.fromDomain(key),
      'Public key retrieved successfully',
      request.originalUrl,
      this.getCorrelationId(request),
    );
  }

  private getCorrelationId(
    request: Request,
  ): string {
    return (
      request.headers[
        AppConstants.CORRELATION_ID_HEADER
      ]?.toString() ?? 'UNKNOWN'
    );
  }
}
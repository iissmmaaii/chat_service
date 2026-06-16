import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';

import { AppConstants } from '../../../common/constants/app.constants';
import { ApiResponseDto } from '../../../common/response/api-response';
import { CurrentUserDecorator } from '../../auth/api/current-user.decorator';
import type { CurrentUser } from '../../auth/application/current-user';
import { GatewayAuthGuard } from '../../auth/infrastructure/gateway-auth.guard';
import { CreatePrivateConversationCommand } from '../application/commands/create-private-conversation.command';
import { GetMyConversationsQuery } from '../application/queries/get-my-conversations.query';
import { CreatePrivateConversationUseCase } from '../application/use-cases/create-private-conversation.usecase';
import { GetMyConversationsUseCase } from '../application/use-cases/get-my-conversations.usecase';
import { ConversationResponseDto } from './dto/conversation-response.dto';
import { CreatePrivateConversationRequestDto } from './dto/create-private-conversation-request.dto';

@ApiTags('Conversations')
@ApiBearerAuth('JWT')
@UseGuards(GatewayAuthGuard)
@Controller({
  path: 'conversations',
  version: '1',
})
export class ConversationsController {
  constructor(
    private readonly createPrivateConversationUseCase: CreatePrivateConversationUseCase,
    private readonly getMyConversationsUseCase: GetMyConversationsUseCase,
  ) {}

  @Post('private')
  @ApiOperation({ summary: 'Create or get private conversation' })
  async createPrivateConversation(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Body() body: CreatePrivateConversationRequestDto,
    @Req() request: Request,
  ): Promise<ApiResponseDto<ConversationResponseDto>> {
    const conversation = await this.createPrivateConversationUseCase.execute(
      new CreatePrivateConversationCommand(currentUser.userId, body.otherUserId),
    );

    return ApiResponseDto.success(
      ConversationResponseDto.fromDomain(conversation),
      'Private conversation created or retrieved successfully',
      request.originalUrl,
      this.getCorrelationId(request),
    );
  }

  @Get()
  @ApiOperation({ summary: 'Get my conversations' })
  async getMyConversations(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Req() request: Request,
  ): Promise<ApiResponseDto<ConversationResponseDto[]>> {
    const conversations = await this.getMyConversationsUseCase.execute(
      new GetMyConversationsQuery(currentUser.userId),
    );

    return ApiResponseDto.success(
      conversations.map(ConversationResponseDto.fromDomain),
      'Conversations retrieved successfully',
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
import {
  Body,
  Controller,
  Get,
  Inject,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';

import { AppConstants } from '../../../common/constants/app.constants';
import { ApiResponseDto } from '../../../common/response/api-response';
import { CurrentUserDecorator } from '../../auth/api/current-user.decorator';
import type { CurrentUser } from '../../auth/application/current-user';
import { GatewayAuthGuard } from '../../auth/infrastructure/gateway-auth.guard';
import { SUPPORT_SESSION_REPOSITORY } from '../../support/domain/repositories/support-session.repository';
import type { SupportSessionRepository } from '../../support/domain/repositories/support-session.repository';
import { CreatePrivateConversationCommand } from '../application/commands/create-private-conversation.command';
import { GetMyConversationsQuery } from '../application/queries/get-my-conversations.query';
import { CreatePrivateConversationUseCase } from '../application/use-cases/create-private-conversation.usecase';
import { GetMyConversationsUseCase } from '../application/use-cases/get-my-conversations.usecase';
import { Conversation } from '../domain/entities/conversation.entity';
import { CONVERSATION_REPOSITORY } from '../domain/repositories/conversation.repository';
import type { ConversationRepository } from '../domain/repositories/conversation.repository';
import { ConversationType } from '../domain/value-objects/conversation-type';
import { ConversationResponseDto } from './dto/conversation-response.dto';
import { CreatePrivateConversationRequestDto } from './dto/create-private-conversation-request.dto';

@ApiTags('Conversations')
@ApiBearerAuth('JWT')
@UseGuards(GatewayAuthGuard)
@Controller({ path: 'conversations', version: '1' })
export class ConversationsController {
  constructor(
    private readonly createPrivateConversationUseCase: CreatePrivateConversationUseCase,
    private readonly getMyConversationsUseCase: GetMyConversationsUseCase,

    @Inject(CONVERSATION_REPOSITORY)
    private readonly conversationRepository: ConversationRepository,

    @Inject(SUPPORT_SESSION_REPOSITORY)
    private readonly supportSessionRepository: SupportSessionRepository,
  ) {}

  @Post('private')
  @ApiOperation({ summary: 'Create or get private conversation' })
  async createPrivateConversation(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Body() body: CreatePrivateConversationRequestDto,
    @Req() request: Request,
  ): Promise<ApiResponseDto<ConversationResponseDto>> {
    const conversation = await this.createPrivateConversationUseCase.execute(
      new CreatePrivateConversationCommand(
        currentUser.userId,
        body.otherUserId,
      ),
    );

    const dto = await this.toConversationResponseDto(
      conversation,
      currentUser.userId,
    );

    return ApiResponseDto.success(
      dto,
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

    const data: ConversationResponseDto[] = [];

    for (const conversation of conversations) {
      data.push(
        await this.toConversationResponseDto(conversation, currentUser.userId),
      );
    }

    return ApiResponseDto.success(
      data,
      'Conversations retrieved successfully',
      request.originalUrl,
      this.getCorrelationId(request),
    );
  }

  private async toConversationResponseDto(
    conversation: Conversation,
    currentUserId: string,
  ): Promise<ConversationResponseDto> {
    const conversationId = conversation.getId()!;
    const participantUserIds =
      await this.conversationRepository.getParticipantUserIds(conversationId);

    let targetUserId: string | null =
      participantUserIds.find((userId) => userId !== currentUserId) ?? null;
    let supportState: string | null = null;
    let customerUserId: string | null = null;
    let assignedAdminUserId: string | null = null;
    let botUserId: string | null = null;

    if (conversation.getType() === ConversationType.SUPPORT) {
      const supportSession =
        await this.supportSessionRepository.findByConversationId(
          conversationId,
        );

      if (supportSession) {
        supportState = supportSession.state;
        customerUserId = supportSession.customerUserId;
        assignedAdminUserId = supportSession.assignedAdminUserId;
        botUserId = supportSession.botUserId;

        if (currentUserId === supportSession.customerUserId) {
          targetUserId =
            supportSession.assignedAdminUserId ?? supportSession.botUserId;
        } else {
          targetUserId = supportSession.customerUserId;
        }
      }
    }

    return ConversationResponseDto.fromDomain(conversation, {
      targetUserId,
      participantUserIds,
      supportState,
      customerUserId,
      assignedAdminUserId,
      botUserId,
    });
  }

  private getCorrelationId(request: Request): string {
    return (
      request.headers[AppConstants.CORRELATION_ID_HEADER]?.toString() ??
      'UNKNOWN'
    );
  }
}

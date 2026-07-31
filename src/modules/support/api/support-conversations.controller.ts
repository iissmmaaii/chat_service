import { Controller, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';

import { AppConstants } from '../../../common/constants/app.constants';
import { ApiResponseDto } from '../../../common/response/api-response';
import { CurrentUserDecorator } from '../../auth/api/current-user.decorator';
import type { CurrentUser } from '../../auth/application/current-user';
import { GatewayAuthGuard } from '../../auth/infrastructure/gateway-auth.guard';
import { ConversationResponseDto } from '../../conversations/api/dto/conversation-response.dto';
import { StartSupportConversationUseCase } from '../application/use-cases/start-support-conversation.usecase';

@ApiTags('Conversations')
@ApiBearerAuth('JWT')
@UseGuards(GatewayAuthGuard)
@Controller({ path: 'conversations', version: '1' })
export class SupportConversationsController {
  constructor(
    private readonly startSupportConversationUseCase: StartSupportConversationUseCase,
  ) {}

  @Post('support')
  @ApiOperation({ summary: 'Create or get support conversation' })
  async startSupportConversation(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Req() request: Request,
  ): Promise<ApiResponseDto<ConversationResponseDto>> {
    const result = await this.startSupportConversationUseCase.execute({
      customerUserId: currentUser.userId,
    });

    return ApiResponseDto.success(
      ConversationResponseDto.fromDomain(result.conversation, {
        targetUserId: result.assignedAdminUserId ?? result.botUserId,
        participantUserIds: [
          currentUser.userId,
          result.botUserId,
          ...(result.assignedAdminUserId ? [result.assignedAdminUserId] : []),
        ],
        supportState: result.supportState,
        customerUserId: currentUser.userId,
        assignedAdminUserId: result.assignedAdminUserId,
        botUserId: result.botUserId,
      }),
      'Support conversation created or retrieved successfully',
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

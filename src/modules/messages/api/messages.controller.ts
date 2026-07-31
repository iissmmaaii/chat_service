import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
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
import { CurrentUserDecorator } from '../../auth/api/current-user.decorator';
import type { CurrentUser } from '../../auth/application/current-user';
import { GatewayAuthGuard } from '../../auth/infrastructure/gateway-auth.guard';
import { SendMessageCommand } from '../application/commands/send-message.command';
import { GetConversationMessagesQuery } from '../application/queries/get-conversation-messages.query';
import { GetConversationMessagesUseCase } from '../application/use-cases/get-conversation-messages.usecase';
import { SendMessageUseCase } from '../application/use-cases/send-message.usecase';
import { MessageResponseDto } from './dto/message-response.dto';
import { SendMessageRequestDto } from './dto/send-message-request.dto';

@ApiTags('Messages')
@ApiBearerAuth('JWT')
@UseGuards(GatewayAuthGuard)
@Controller({
  path: 'conversations/:conversationId/messages',
  version: '1',
})
export class MessagesController {
  constructor(
    private readonly sendMessageUseCase: SendMessageUseCase,

    private readonly getConversationMessagesUseCase: GetConversationMessagesUseCase,
  ) {}

  @Post()
  @ApiOperation({
    summary: 'Send message',
  })
  @ApiParam({
    name: 'conversationId',
  })
  async sendMessage(
    @Param('conversationId')
    conversationId: string,

    @CurrentUserDecorator()
    currentUser: CurrentUser,

    @Body()
    body: SendMessageRequestDto,

    @Req()
    request: Request,
  ): Promise<ApiResponseDto<MessageResponseDto>> {
    const mode = body.messageMode ?? 'ENCRYPTED';

    const message =
      mode === 'CLEAR_TEXT'
        ? await this.sendMessageUseCase.executeClearText({
            conversationId,
            senderUserId: currentUser.userId,
            clientMessageId: body.clientMessageId,
            clearText: body.clearText ?? '',
            handoffReplayOfMessageId: body.handoffReplayOfMessageId ?? null,
          })
        : await this.sendMessageUseCase.execute(
            new SendMessageCommand(
              conversationId,
              currentUser.userId,
              body.senderKeyId ?? '',
              body.clientMessageId,
              body.ciphertext ?? '',
              body.nonceBase64 ?? '',
              body.senderSignatureBase64 ?? '',
              body.handoffReplayOfMessageId ?? null,
            ),
          );

    return ApiResponseDto.success(
      MessageResponseDto.fromDomain(message),
      'Message sent successfully',
      request.originalUrl,
      this.getCorrelationId(request),
    );
  }

  @Get()
  @ApiOperation({
    summary: 'Get conversation messages',
  })
  @ApiParam({
    name: 'conversationId',
  })
  async getMessages(
    @Param('conversationId')
    conversationId: string,

    @CurrentUserDecorator()
    currentUser: CurrentUser,

    @Query('limit')
    limitRaw: string | undefined,

    @Query('before')
    beforeRaw: string | undefined,

    @Req()
    request: Request,
  ): Promise<ApiResponseDto<MessageResponseDto[]>> {
    const limit = Math.min(Number(limitRaw ?? 50), 100);

    const before = beforeRaw ? new Date(beforeRaw) : undefined;

    const messages = await this.getConversationMessagesUseCase.execute(
      new GetConversationMessagesQuery(
        conversationId,
        currentUser.userId,
        limit,
        before,
      ),
    );

    return ApiResponseDto.success(
      messages.map((message) => MessageResponseDto.fromDomain(message)),
      'Messages retrieved successfully',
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

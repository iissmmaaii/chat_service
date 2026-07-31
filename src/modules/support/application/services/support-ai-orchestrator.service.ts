import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { CONVERSATION_REPOSITORY } from '../../../conversations/domain/repositories/conversation.repository';
import type { ConversationRepository } from '../../../conversations/domain/repositories/conversation.repository';
import { ParticipantRole } from '../../../conversations/domain/value-objects/participant-role';
import { SendMessageUseCase } from '../../../messages/application/use-cases/send-message.usecase';
import type { ChatMessage } from '../../../messages/domain/entites/chat-message.entity';
import { AiChatClientService } from '../../infrastructure/ai/ai-chat-client.service';
import { AdminUserResolverService } from '../../infrastructure/identity/admin-user-resolver.service';
import { SUPPORT_SESSION_REPOSITORY } from '../../domain/repositories/support-session.repository';
import type { SupportSessionRepository } from '../../domain/repositories/support-session.repository';

export type SupportBotProcessResult = {
  botMessage: ChatMessage;
  handoff: boolean;
  assignedAdminUserId: string | null;
  handoffReason: string | null;
  confidence: number;
  adminSummary: string | null;
};

@Injectable()
export class SupportAiOrchestratorService {
  constructor(
    private readonly configService: ConfigService,
    private readonly aiChatClientService: AiChatClientService,
    private readonly adminUserResolverService: AdminUserResolverService,
    private readonly sendMessageUseCase: SendMessageUseCase,

    @Inject(CONVERSATION_REPOSITORY)
    private readonly conversationRepository: ConversationRepository,

    @Inject(SUPPORT_SESSION_REPOSITORY)
    private readonly supportSessionRepository: SupportSessionRepository,
  ) {}

  async processBotMessage(params: {
    conversationId: string;
    customerUserId: string;
    userMessageId: string;
    userClientMessageId: string;
    clearText: string;
  }): Promise<SupportBotProcessResult> {
    const botUserId = this.configService.getOrThrow<string>(
      'SUPPORT_BOT_USER_ID',
    );

    const aiResult = await this.aiChatClientService.answer({
      conversationId: params.conversationId,
      userId: params.customerUserId,
      message: params.clearText,
      language: 'ar',
    });

    const botMessage = await this.sendMessageUseCase.executeClearText({
      conversationId: params.conversationId,
      senderUserId: botUserId,
      clientMessageId: `bot-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      clearText: aiResult.answer,
    });

    if (!aiResult.shouldHandoffToAdmin) {
      return {
        botMessage,
        handoff: false,
        assignedAdminUserId: null,
        handoffReason: null,
        confidence: aiResult.confidence,
        adminSummary: null,
      };
    }

    const supportAdmin =
      await this.adminUserResolverService.resolveSupportAdmin();
    const adminUserId = supportAdmin.userId;

    await this.conversationRepository.addParticipant({
      conversationId: params.conversationId,
      userId: adminUserId,
      role: ParticipantRole.SUPPORT_AGENT,
    });

    const summary =
      aiResult.adminSummary?.trim() ||
      this.buildDefaultSummary({
        reason: aiResult.handoffReason,
        message: params.clearText,
        confidence: aiResult.confidence,
      });

    await this.supportSessionRepository.activateAdmin({
      conversationId: params.conversationId,
      assignedAdminUserId: adminUserId,
      handoffReason: aiResult.handoffReason,
      lastAiConfidence: aiResult.confidence,
      aiSummary: summary,
      handoffSourceClientMessageId: params.userClientMessageId,
      handoffSourceMessageId: params.userMessageId,
    });

    return {
      botMessage,
      handoff: true,
      assignedAdminUserId: adminUserId,
      handoffReason: aiResult.handoffReason,
      confidence: aiResult.confidence,
      adminSummary: summary,
    };
  }

  private buildDefaultSummary(params: {
    reason: string | null;
    message: string;
    confidence: number;
  }): string {
    return [
      `Reason: ${params.reason ?? 'UNKNOWN'}`,
      `AI confidence: ${params.confidence}`,
      `Last user message: ${params.message}`,
    ].join('\n');
  }
}

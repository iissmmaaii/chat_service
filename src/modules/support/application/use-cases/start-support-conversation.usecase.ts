import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { CONVERSATION_REPOSITORY } from '../../../conversations/domain/repositories/conversation.repository';
import type { ConversationRepository } from '../../../conversations/domain/repositories/conversation.repository';
import type { Conversation } from '../../../conversations/domain/entities/conversation.entity';
import { SUPPORT_SESSION_REPOSITORY } from '../../domain/repositories/support-session.repository';
import type { SupportSessionRepository } from '../../domain/repositories/support-session.repository';
import { SupportSessionState } from '../../domain/value-objects/support-session-state';

export type SupportConversationResult = {
  conversation: Conversation;
  supportState: string;
  assignedAdminUserId: string | null;
  botUserId: string;
};

@Injectable()
export class StartSupportConversationUseCase {
  constructor(
    private readonly configService: ConfigService,

    @Inject(CONVERSATION_REPOSITORY)
    private readonly conversationRepository: ConversationRepository,

    @Inject(SUPPORT_SESSION_REPOSITORY)
    private readonly supportSessionRepository: SupportSessionRepository,
  ) {}

  async execute(params: {
    customerUserId: string;
  }): Promise<SupportConversationResult> {
    const botUserId = this.configService.getOrThrow<string>(
      'SUPPORT_BOT_USER_ID',
    );

    const existingSession =
      await this.supportSessionRepository.findOpenByCustomerUserId(
        params.customerUserId,
      );

    if (existingSession) {
      const conversation = await this.conversationRepository.findById(
        existingSession.conversationId,
      );

      if (conversation) {
        return {
          conversation,
          supportState: existingSession.state,
          assignedAdminUserId: existingSession.assignedAdminUserId,
          botUserId: existingSession.botUserId,
        };
      }
    }

    const conversation =
      await this.conversationRepository.createSupportConversation({
        creatorUserId: params.customerUserId,
        botUserId,
      });

    await this.supportSessionRepository.create({
      conversationId: conversation.getId()!,
      customerUserId: params.customerUserId,
      botUserId,
      state: SupportSessionState.BOT_ACTIVE,
    });

    return {
      conversation,
      supportState: SupportSessionState.BOT_ACTIVE,
      assignedAdminUserId: null,
      botUserId,
    };
  }
}

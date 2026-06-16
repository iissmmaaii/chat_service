import {
  Inject,
  Injectable,
} from '@nestjs/common';

import { EnsureConversationMemberUseCase } from '../../../conversations/application/use-cases/ensure-conversation-member.usecase';

import {
  CHAT_MESSAGE_REPOSITORY,
} from '../../domain/repositories/chat-message.repository';

import type {
  GetConversationMessagesQuery,
} from '../queries/get-conversation-messages.query';

import type {
  ChatMessage,
} from '../../domain/entites/chat-message.entity';

import type {
  ChatMessageRepository,
} from '../../domain/repositories/chat-message.repository';

@Injectable()
export class GetConversationMessagesUseCase {
  constructor(
    @Inject(CHAT_MESSAGE_REPOSITORY)
    private readonly chatMessageRepository:
      ChatMessageRepository,

    private readonly ensureConversationMemberUseCase:
      EnsureConversationMemberUseCase,
  ) {}

  async execute(
    query: GetConversationMessagesQuery,
  ): Promise<ChatMessage[]> {
    await this.ensureConversationMemberUseCase.execute({
      conversationId: query.conversationId,
      userId: query.requesterUserId,
    });

    return this.chatMessageRepository.findByConversationId({
      conversationId: query.conversationId,
      limit: query.limit,
      before: query.before,
    });
  }
}
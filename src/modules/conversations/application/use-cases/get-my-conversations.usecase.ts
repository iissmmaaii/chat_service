import { Inject, Injectable } from '@nestjs/common';

import { CONVERSATION_REPOSITORY } from '../../domain/repositories/conversation.repository';

import type { GetMyConversationsQuery } from '../queries/get-my-conversations.query';
import type { Conversation } from '../../domain/entities/conversation.entity';
import type { ConversationRepository } from '../../domain/repositories/conversation.repository';

@Injectable()
export class GetMyConversationsUseCase {
  constructor(
    @Inject(CONVERSATION_REPOSITORY)
    private readonly conversationRepository: ConversationRepository,
  ) {}

  async execute(
    query: GetMyConversationsQuery,
  ): Promise<Conversation[]> {
    return this.conversationRepository.findMyConversations(query.userId);
  }
}
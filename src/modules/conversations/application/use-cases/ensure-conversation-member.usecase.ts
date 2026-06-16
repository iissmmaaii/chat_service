import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CONVERSATION_REPOSITORY,
} from '../../domain/repositories/conversation.repository';

import type {
  ConversationRepository,
} from '../../domain/repositories/conversation.repository';

@Injectable()
export class EnsureConversationMemberUseCase {
  constructor(
    @Inject(CONVERSATION_REPOSITORY)
    private readonly conversationRepository: ConversationRepository,
  ) {}

  async execute(params: {
    conversationId: string;
    userId: string;
  }): Promise<void> {
    const conversation = await this.conversationRepository.findById(
      params.conversationId,
    );

    if (!conversation) {
      throw new NotFoundException({
        message: 'Conversation not found',
        errorCode: 'CONVERSATION_NOT_FOUND',
      });
    }

    const isParticipant =
      await this.conversationRepository.isParticipant(
        params.conversationId,
        params.userId,
      );

    if (!isParticipant) {
      throw new ForbiddenException({
        message: 'User is not participant in this conversation',
        errorCode: 'CONVERSATION_ACCESS_DENIED',
      });
    }
  }
}
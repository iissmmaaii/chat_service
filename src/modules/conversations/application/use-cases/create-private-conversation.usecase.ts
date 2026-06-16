import {
  BadRequestException,
  Inject,
  Injectable,
} from '@nestjs/common';

import { CreatePrivateConversationCommand } from '../commands/create-private-conversation.command';
import { CONVERSATION_REPOSITORY } from '../../domain/repositories/conversation.repository';

import type { Conversation } from '../../domain/entities/conversation.entity';
import type { ConversationRepository } from '../../domain/repositories/conversation.repository';

@Injectable()
export class CreatePrivateConversationUseCase {
  constructor(
    @Inject(CONVERSATION_REPOSITORY)
    private readonly conversationRepository: ConversationRepository,
  ) {}

  async execute(
    command: CreatePrivateConversationCommand,
  ): Promise<Conversation> {
    if (command.creatorUserId === command.otherUserId) {
      throw new BadRequestException({
        message: 'Cannot create private conversation with yourself',
        errorCode: 'PRIVATE_CONVERSATION_SELF_NOT_ALLOWED',
      });
    }

    return this.conversationRepository.createPrivateConversation({
      creatorUserId: command.creatorUserId,
      otherUserId: command.otherUserId,
    });
  }
}
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SUPPORT_SESSION_REPOSITORY } from '../support/domain/repositories/support-session.repository';
import { SupportSessionOrmEntity } from '../support/infrastructure/persistence/entities/support-session.orm-entity';
import { TypeOrmSupportSessionRepository } from '../support/infrastructure/persistence/typeorm-support-session.repository';
import { ConversationsController } from './api/conversations.controller';
import { CreatePrivateConversationUseCase } from './application/use-cases/create-private-conversation.usecase';
import { EnsureConversationMemberUseCase } from './application/use-cases/ensure-conversation-member.usecase';
import { GetMyConversationsUseCase } from './application/use-cases/get-my-conversations.usecase';
import { CONVERSATION_REPOSITORY } from './domain/repositories/conversation.repository';
import { ConversationOrmEntity } from './infrastructure/persistence/entities/conversation.orm-entity';
import { ConversationParticipantOrmEntity } from './infrastructure/persistence/entities/conversation-participant.orm-entity';
import { TypeOrmConversationRepository } from './infrastructure/persistence/typeorm-conversation.repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ConversationOrmEntity,
      ConversationParticipantOrmEntity,
      SupportSessionOrmEntity,
    ]),
  ],
  controllers: [ConversationsController],
  providers: [
    CreatePrivateConversationUseCase,
    GetMyConversationsUseCase,
    EnsureConversationMemberUseCase,
    {
      provide: CONVERSATION_REPOSITORY,
      useClass: TypeOrmConversationRepository,
    },
    {
      provide: SUPPORT_SESSION_REPOSITORY,
      useClass: TypeOrmSupportSessionRepository,
    },
  ],
  exports: [
    CreatePrivateConversationUseCase,
    GetMyConversationsUseCase,
    EnsureConversationMemberUseCase,
    CONVERSATION_REPOSITORY,
  ],
})
export class ConversationsModule {}

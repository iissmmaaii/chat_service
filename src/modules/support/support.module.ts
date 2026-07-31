import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ConversationsModule } from '../conversations/conversations.module';
import { MessagesModule } from '../messages/messages.module';
import { SupportConversationsController } from './api/support-conversations.controller';
import { SupportAdminController } from './api/support-admin.controller';
import { SupportAiOrchestratorService } from './application/services/support-ai-orchestrator.service';
import { StartSupportConversationUseCase } from './application/use-cases/start-support-conversation.usecase';
import { SUPPORT_SESSION_REPOSITORY } from './domain/repositories/support-session.repository';
import { AiChatClientService } from './infrastructure/ai/ai-chat-client.service';
import { AdminUserResolverService } from './infrastructure/identity/admin-user-resolver.service';
import { SupportSessionOrmEntity } from './infrastructure/persistence/entities/support-session.orm-entity';
import { TypeOrmSupportSessionRepository } from './infrastructure/persistence/typeorm-support-session.repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([SupportSessionOrmEntity]),
    ConversationsModule,
    MessagesModule,
  ],
  controllers: [SupportConversationsController, SupportAdminController],
  providers: [
    AiChatClientService,
    AdminUserResolverService,
    StartSupportConversationUseCase,
    SupportAiOrchestratorService,
    {
      provide: SUPPORT_SESSION_REPOSITORY,
      useClass: TypeOrmSupportSessionRepository,
    },
  ],
  exports: [
    AiChatClientService,
    AdminUserResolverService,
    StartSupportConversationUseCase,
    SupportAiOrchestratorService,
    SUPPORT_SESSION_REPOSITORY,
  ],
})
export class SupportModule {}

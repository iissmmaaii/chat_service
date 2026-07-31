import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ConversationsModule } from '../conversations/conversations.module';
import { KeysModule } from '../keys/keys.module';
import { MessagesController } from './api/messages.controller';
import { GetConversationMessagesUseCase } from './application/use-cases/get-conversation-messages.usecase';
import { SendMessageUseCase } from './application/use-cases/send-message.usecase';
import { CHAT_MESSAGE_REPOSITORY } from './domain/repositories/chat-message.repository';
import { MESSAGE_SIGNATURE_SERVICE } from './domain/services/message-signature.service';
import { NodeMessageSignatureService } from './infrastructure/crypto/node-message-signature.service';
import { ChatMessageOrmEntity } from './infrastructure/persistence/entities/chat-message.orm-entity';
import { TypeOrmChatMessageRepository } from './infrastructure/persistence/typeorm-chat-message.repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([ChatMessageOrmEntity]),
    ConversationsModule,
    KeysModule,
  ],
  controllers: [MessagesController],
  providers: [
    SendMessageUseCase,
    GetConversationMessagesUseCase,
    {
      provide: CHAT_MESSAGE_REPOSITORY,
      useClass: TypeOrmChatMessageRepository,
    },
    {
      provide: MESSAGE_SIGNATURE_SERVICE,
      useClass: NodeMessageSignatureService,
    },
  ],
  exports: [SendMessageUseCase, GetConversationMessagesUseCase],
})
export class MessagesModule {}

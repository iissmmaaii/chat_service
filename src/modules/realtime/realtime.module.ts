import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { ConversationsModule } from '../conversations/conversations.module';
import { MessagesModule } from '../messages/messages.module';
import { SupportModule } from '../support/support.module';
import { ChatGateway } from './gateway/chat.gateway';
import { RealtimeConfigController } from './realtime-config.controller';

@Module({
  imports: [AuthModule, ConversationsModule, MessagesModule, SupportModule],
  controllers: [RealtimeConfigController],
  providers: [ChatGateway],
})
export class RealtimeModule {}

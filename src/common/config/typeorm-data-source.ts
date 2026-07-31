import 'dotenv/config';
import { DataSource } from 'typeorm';

import { ChatUserPublicKeyOrmEntity } from '../../modules/keys/infrastructure/persistence/entities/chat-user-public-key.orm-entity';
import { ConversationOrmEntity } from '../../modules/conversations/infrastructure/persistence/entities/conversation.orm-entity';
import { ConversationParticipantOrmEntity } from '../../modules/conversations/infrastructure/persistence/entities/conversation-participant.orm-entity';
import { ChatMessageOrmEntity } from '../../modules/messages/infrastructure/persistence/entities/chat-message.orm-entity';
import { SupportSessionOrmEntity } from '../../modules/support/infrastructure/persistence/entities/support-session.orm-entity';

export default new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: [
    ChatUserPublicKeyOrmEntity,
    ConversationOrmEntity,
    ConversationParticipantOrmEntity,
    ChatMessageOrmEntity,
    SupportSessionOrmEntity,
  ],
  migrations: ['src/database/migrations/*.ts'],
  synchronize: false,
  logging: process.env.NODE_ENV !== 'production',
});

import type { ChatMessage } from '../entites/chat-message.entity';

export const CHAT_MESSAGE_REPOSITORY = Symbol(
  'CHAT_MESSAGE_REPOSITORY',
);

export interface ChatMessageRepository {
  save(message: ChatMessage): Promise<ChatMessage>;

  findByConversationId(params: {
    conversationId: string;
    limit: number;
    before?: Date;
  }): Promise<ChatMessage[]>;
}
import type { Conversation } from '../entities/conversation.entity';

export const CONVERSATION_REPOSITORY = Symbol(
  'CONVERSATION_REPOSITORY',
);

export interface ConversationRepository {
  createPrivateConversation(params: {
    creatorUserId: string;
    otherUserId: string;
  }): Promise<Conversation>;

  findMyConversations(userId: string): Promise<Conversation[]>;

  findById(
    conversationId: string,
  ): Promise<Conversation | null>;

  isParticipant(
    conversationId: string,
    userId: string,
  ): Promise<boolean>;

  getParticipantUserIds(
    conversationId: string,
  ): Promise<string[]>;

  touchLastMessageAt(
    conversationId: string,
  ): Promise<void>;
}
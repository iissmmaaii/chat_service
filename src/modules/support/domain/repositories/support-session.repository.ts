import { SupportSessionOrmEntity } from '../../infrastructure/persistence/entities/support-session.orm-entity';

export const SUPPORT_SESSION_REPOSITORY = Symbol('SUPPORT_SESSION_REPOSITORY');

export interface SupportSessionRepository {
  create(params: {
    conversationId: string;
    customerUserId: string;
    botUserId: string;
    state: string;
  }): Promise<SupportSessionOrmEntity>;

  findByConversationId(
    conversationId: string,
  ): Promise<SupportSessionOrmEntity | null>;

  findOpenByCustomerUserId(
    customerUserId: string,
  ): Promise<SupportSessionOrmEntity | null>;

  activateAdmin(params: {
    conversationId: string;
    assignedAdminUserId: string;
    handoffReason: string | null;
    lastAiConfidence: number | null;
    aiSummary: string | null;
    handoffSourceClientMessageId: string;
    handoffSourceMessageId: string;
  }): Promise<SupportSessionOrmEntity>;
}

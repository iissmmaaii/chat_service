import { ConversationStatus } from '../value-objects/conversation-status';
import { ConversationType } from '../value-objects/conversation-type';

export class Conversation {
  private constructor(
    private readonly id: string | null,
    private readonly type: ConversationType,
    private readonly status: ConversationStatus,
    private readonly createdByUserId: string,
    private readonly pairKey: string | null,
    private readonly createdAt?: Date,
    private readonly updatedAt?: Date,
    private readonly lastMessageAt?: Date | null,
  ) {}

  static createPrivate(params: {
    createdByUserId: string;
    otherUserId: string;
  }): Conversation {
    return new Conversation(
      null,
      ConversationType.PRIVATE,
      ConversationStatus.ACTIVE,
      params.createdByUserId,
      Conversation.createPairKey(params.createdByUserId, params.otherUserId),
    );
  }

  static createSupport(params: { createdByUserId: string }): Conversation {
    return new Conversation(
      null,
      ConversationType.SUPPORT,
      ConversationStatus.ACTIVE,
      params.createdByUserId,
      null,
    );
  }

  static fromPersistence(params: {
    id: string;
    type: string;
    status: string;
    createdByUserId: string;
    pairKey: string | null;
    createdAt: Date;
    updatedAt: Date;
    lastMessageAt: Date | null;
  }): Conversation {
    return new Conversation(
      params.id,
      params.type as ConversationType,
      params.status as ConversationStatus,
      params.createdByUserId,
      params.pairKey,
      params.createdAt,
      params.updatedAt,
      params.lastMessageAt,
    );
  }

  static createPairKey(firstUserId: string, secondUserId: string): string {
    return [firstUserId, secondUserId].sort().join(':');
  }

  getId(): string | null {
    return this.id;
  }
  getType(): ConversationType {
    return this.type;
  }
  getStatus(): ConversationStatus {
    return this.status;
  }
  getCreatedByUserId(): string {
    return this.createdByUserId;
  }
  getPairKey(): string | null {
    return this.pairKey;
  }
  getCreatedAt(): Date | undefined {
    return this.createdAt;
  }
  getUpdatedAt(): Date | undefined {
    return this.updatedAt;
  }
  getLastMessageAt(): Date | null | undefined {
    return this.lastMessageAt;
  }
}

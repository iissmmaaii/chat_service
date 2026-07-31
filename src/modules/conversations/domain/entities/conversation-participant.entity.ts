import { ParticipantRole } from '../value-objects/participant-role';

export class ConversationParticipant {
  private constructor(
    private readonly id: string | null,
    private readonly conversationId: string,
    private readonly userId: string,
    private readonly role: ParticipantRole,
    private readonly joinedAt?: Date,
    private readonly leftAt?: Date | null,
  ) {}

  static createMember(params: {
    conversationId: string;
    userId: string;
  }): ConversationParticipant {
    return new ConversationParticipant(
      null,
      params.conversationId,
      params.userId,
      ParticipantRole.MEMBER,
    );
  }

  static fromPersistence(params: {
    id: string;
    conversationId: string;
    userId: string;
    role: string;
    joinedAt: Date;
    leftAt: Date | null;
  }): ConversationParticipant {
    return new ConversationParticipant(
      params.id,
      params.conversationId,
      params.userId,
      params.role as ParticipantRole,
      params.joinedAt,
      params.leftAt,
    );
  }

  getId(): string | null {
    return this.id;
  }

  getConversationId(): string {
    return this.conversationId;
  }

  getUserId(): string {
    return this.userId;
  }

  getRole(): ParticipantRole {
    return this.role;
  }

  getJoinedAt(): Date | undefined {
    return this.joinedAt;
  }

  getLeftAt(): Date | null | undefined {
    return this.leftAt;
  }
}

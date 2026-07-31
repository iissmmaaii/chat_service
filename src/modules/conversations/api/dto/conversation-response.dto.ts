import { ApiProperty } from '@nestjs/swagger';

import { Conversation } from '../../domain/entities/conversation.entity';

export class ConversationResponseDto {
  @ApiProperty()
  conversationId!: string;

  @ApiProperty()
  type!: string;

  @ApiProperty()
  status!: string;

  @ApiProperty()
  createdByUserId!: string;

  @ApiProperty({ nullable: true })
  targetUserId?: string | null;

  @ApiProperty({ type: [String] })
  participantUserIds!: string[];

  @ApiProperty({ nullable: true })
  lastMessageAt!: Date | null;

  @ApiProperty()
  createdAt!: Date | null;

  @ApiProperty({ nullable: true })
  supportState?: string | null;

  @ApiProperty({ nullable: true })
  customerUserId?: string | null;

  @ApiProperty({ nullable: true })
  assignedAdminUserId?: string | null;

  @ApiProperty({ nullable: true })
  botUserId?: string | null;

  static fromDomain(
    conversation: Conversation,
    extra?: {
      targetUserId?: string | null;
      participantUserIds?: string[];
      supportState?: string | null;
      customerUserId?: string | null;
      assignedAdminUserId?: string | null;
      botUserId?: string | null;
    },
  ): ConversationResponseDto {
    return {
      conversationId: conversation.getId()!,
      type: conversation.getType(),
      status: conversation.getStatus(),
      createdByUserId: conversation.getCreatedByUserId(),
      targetUserId: extra?.targetUserId ?? null,
      participantUserIds: extra?.participantUserIds ?? [],
      lastMessageAt: conversation.getLastMessageAt() ?? null,
      createdAt: conversation.getCreatedAt() ?? null,
      supportState: extra?.supportState ?? null,
      customerUserId: extra?.customerUserId ?? null,
      assignedAdminUserId: extra?.assignedAdminUserId ?? null,
      botUserId: extra?.botUserId ?? null,
    };
  }
}

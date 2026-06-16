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
  lastMessageAt!: Date | null;

  @ApiProperty()
  createdAt!: Date | null;

  static fromDomain(conversation: Conversation): ConversationResponseDto {
    return {
      conversationId: conversation.getId()!,
      type: conversation.getType(),
      status: conversation.getStatus(),
      createdByUserId: conversation.getCreatedByUserId(),
      lastMessageAt: conversation.getLastMessageAt() ?? null,
      createdAt: conversation.getCreatedAt() ?? null,
    };
  }
}
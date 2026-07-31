import { ApiProperty } from '@nestjs/swagger';

import type { ChatMessage } from '../../domain/entites/chat-message.entity';

export class MessageResponseDto {
  @ApiProperty()
  messageId!: string;

  @ApiProperty()
  conversationId!: string;

  @ApiProperty()
  senderUserId!: string;

  @ApiProperty({ nullable: true })
  senderKeyId!: string | null;

  @ApiProperty()
  clientMessageId!: string;

  @ApiProperty({ enum: ['ENCRYPTED', 'CLEAR_TEXT'] })
  messageMode!: string;

  @ApiProperty({ nullable: true })
  ciphertext!: string | null;

  @ApiProperty({ nullable: true })
  ciphertextSha256!: string | null;

  @ApiProperty({ nullable: true })
  nonceBase64!: string | null;

  @ApiProperty({ nullable: true })
  senderSignatureBase64!: string | null;

  @ApiProperty({ nullable: true })
  clearText!: string | null;

  @ApiProperty({ nullable: true })
  handoffReplayOfMessageId!: string | null;

  @ApiProperty()
  status!: string;

  @ApiProperty()
  createdAt!: Date | null;

  static fromDomain(message: ChatMessage): MessageResponseDto {
    return {
      messageId: message.getId()!,
      conversationId: message.getConversationId(),
      senderUserId: message.getSenderUserId(),
      senderKeyId: message.getSenderKeyIdOrNull(),
      clientMessageId: message.getClientMessageId(),
      messageMode: message.getMessageMode(),
      ciphertext: message.getCiphertextOrNull(),
      ciphertextSha256: message.getCiphertextSha256OrNull(),
      nonceBase64: message.getNonceBase64OrNull(),
      senderSignatureBase64: message.getSenderSignatureBase64OrNull(),
      clearText: message.getClearTextOrNull(),
      handoffReplayOfMessageId: message.getHandoffReplayOfMessageId(),
      status: message.getStatus(),
      createdAt: message.getCreatedAt() ?? null,
    };
  }
}

import { ApiProperty } from '@nestjs/swagger';

import type { ChatMessage } from '../../domain/entites/chat-message.entity';
export class MessageResponseDto {
  @ApiProperty()
  messageId!: string;

  @ApiProperty()
  conversationId!: string;

  @ApiProperty()
  senderUserId!: string;

  @ApiProperty()
  senderKeyId!: string;

  @ApiProperty()
  clientMessageId!: string;

  @ApiProperty()
  ciphertext!: string;

  @ApiProperty()
  ciphertextSha256!: string;

  @ApiProperty()
  nonceBase64!: string;

  @ApiProperty()
  senderSignatureBase64!: string;

  @ApiProperty()
  status!: string;

  @ApiProperty()
  createdAt!: Date | null;

  static fromDomain(
    message: ChatMessage,
  ): MessageResponseDto {
    return {
      messageId: message.getId()!,
      conversationId: message.getConversationId(),
      senderUserId: message.getSenderUserId(),
      senderKeyId: message.getSenderKeyId(),
      clientMessageId: message.getClientMessageId(),
      ciphertext: message.getCiphertext(),
      ciphertextSha256:
        message.getCiphertextSha256(),
      nonceBase64: message.getNonceBase64(),
      senderSignatureBase64:
        message.getSenderSignatureBase64(),
      status: message.getStatus(),
      createdAt: message.getCreatedAt() ?? null,
    };
  }
}
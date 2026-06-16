import { MessageStatus } from '../value-objects/message-status';

export class ChatMessage {
  private constructor(
    private readonly id: string | null,
    private readonly conversationId: string,
    private readonly senderUserId: string,
    private readonly senderKeyId: string,
    private readonly clientMessageId: string,
    private readonly ciphertext: string,
    private readonly ciphertextSha256: string,
    private readonly nonceBase64: string,
    private readonly senderSignatureBase64: string,
    private readonly status: MessageStatus,
    private readonly createdAt?: Date,
  ) {}

  static create(params: {
    conversationId: string;
    senderUserId: string;
    senderKeyId: string;
    clientMessageId: string;
    ciphertext: string;
    ciphertextSha256: string;
    nonceBase64: string;
    senderSignatureBase64: string;
  }): ChatMessage {
    return new ChatMessage(
      null,
      params.conversationId,
      params.senderUserId,
      params.senderKeyId,
      params.clientMessageId,
      params.ciphertext,
      params.ciphertextSha256,
      params.nonceBase64,
      params.senderSignatureBase64,
      MessageStatus.SENT,
    );
  }

  static fromPersistence(params: {
    id: string;
    conversationId: string;
    senderUserId: string;
    senderKeyId: string;
    clientMessageId: string;
    ciphertext: string;
    ciphertextSha256: string;
    nonceBase64: string;
    senderSignatureBase64: string;
    status: string;
    createdAt: Date;
  }): ChatMessage {
    return new ChatMessage(
      params.id,
      params.conversationId,
      params.senderUserId,
      params.senderKeyId,
      params.clientMessageId,
      params.ciphertext,
      params.ciphertextSha256,
      params.nonceBase64,
      params.senderSignatureBase64,
      params.status as MessageStatus,
      params.createdAt,
    );
  }

  getId(): string | null {
    return this.id;
  }

  getConversationId(): string {
    return this.conversationId;
  }

  getSenderUserId(): string {
    return this.senderUserId;
  }

  getSenderKeyId(): string {
    return this.senderKeyId;
  }

  getClientMessageId(): string {
    return this.clientMessageId;
  }

  getCiphertext(): string {
    return this.ciphertext;
  }

  getCiphertextSha256(): string {
    return this.ciphertextSha256;
  }

  getNonceBase64(): string {
    return this.nonceBase64;
  }

  getSenderSignatureBase64(): string {
    return this.senderSignatureBase64;
  }

  getStatus(): MessageStatus {
    return this.status;
  }

  getCreatedAt(): Date | undefined {
    return this.createdAt;
  }
}
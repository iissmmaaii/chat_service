import { MessageMode } from '../value-objects/message-mode';
import { MessageStatus } from '../value-objects/message-status';

export class ChatMessage {
  private constructor(
    private readonly id: string | null,
    private readonly conversationId: string,
    private readonly senderUserId: string,
    private readonly clientMessageId: string,
    private readonly messageMode: MessageMode,
    private readonly status: MessageStatus,
    private readonly senderKeyId: string | null,
    private readonly ciphertext: string | null,
    private readonly ciphertextSha256: string | null,
    private readonly nonceBase64: string | null,
    private readonly senderSignatureBase64: string | null,
    private readonly clearText: string | null,
    private readonly handoffReplayOfMessageId: string | null,
    private readonly createdAt?: Date,
  ) {}

  static createEncrypted(params: {
    conversationId: string;
    senderUserId: string;
    senderKeyId: string;
    clientMessageId: string;
    ciphertext: string;
    ciphertextSha256: string;
    nonceBase64: string;
    senderSignatureBase64: string;
    handoffReplayOfMessageId?: string | null;
  }): ChatMessage {
    return new ChatMessage(
      null,
      params.conversationId,
      params.senderUserId,
      params.clientMessageId,
      MessageMode.ENCRYPTED,
      MessageStatus.SENT,
      params.senderKeyId,
      params.ciphertext,
      params.ciphertextSha256,
      params.nonceBase64,
      params.senderSignatureBase64,
      null,
      params.handoffReplayOfMessageId ?? null,
    );
  }

  static createClearText(params: {
    conversationId: string;
    senderUserId: string;
    clientMessageId: string;
    clearText: string;
    handoffReplayOfMessageId?: string | null;
  }): ChatMessage {
    return new ChatMessage(
      null,
      params.conversationId,
      params.senderUserId,
      params.clientMessageId,
      MessageMode.CLEAR_TEXT,
      MessageStatus.SENT,
      null,
      null,
      null,
      null,
      null,
      params.clearText,
      params.handoffReplayOfMessageId ?? null,
    );
  }

  static fromPersistence(params: {
    id: string;
    conversationId: string;
    senderUserId: string;
    senderKeyId: string | null;
    clientMessageId: string;
    ciphertext: string | null;
    ciphertextSha256: string | null;
    nonceBase64: string | null;
    senderSignatureBase64: string | null;
    clearText: string | null;
    messageMode: string;
    status: string;
    handoffReplayOfMessageId: string | null;
    createdAt: Date;
  }): ChatMessage {
    return new ChatMessage(
      params.id,
      params.conversationId,
      params.senderUserId,
      params.clientMessageId,
      params.messageMode as MessageMode,
      params.status as MessageStatus,
      params.senderKeyId,
      params.ciphertext,
      params.ciphertextSha256,
      params.nonceBase64,
      params.senderSignatureBase64,
      params.clearText,
      params.handoffReplayOfMessageId,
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
    return this.senderKeyId ?? '';
  }
  getSenderKeyIdOrNull(): string | null {
    return this.senderKeyId;
  }
  getClientMessageId(): string {
    return this.clientMessageId;
  }
  getCiphertext(): string {
    return this.ciphertext ?? '';
  }
  getCiphertextOrNull(): string | null {
    return this.ciphertext;
  }
  getCiphertextSha256(): string {
    return this.ciphertextSha256 ?? '';
  }
  getCiphertextSha256OrNull(): string | null {
    return this.ciphertextSha256;
  }
  getNonceBase64(): string {
    return this.nonceBase64 ?? '';
  }
  getNonceBase64OrNull(): string | null {
    return this.nonceBase64;
  }
  getSenderSignatureBase64(): string {
    return this.senderSignatureBase64 ?? '';
  }
  getSenderSignatureBase64OrNull(): string | null {
    return this.senderSignatureBase64;
  }
  getClearText(): string {
    return this.clearText ?? '';
  }
  getClearTextOrNull(): string | null {
    return this.clearText;
  }
  getMessageMode(): MessageMode {
    return this.messageMode;
  }
  getStatus(): MessageStatus {
    return this.status;
  }
  getHandoffReplayOfMessageId(): string | null {
    return this.handoffReplayOfMessageId;
  }
  getCreatedAt(): Date | undefined {
    return this.createdAt;
  }
}

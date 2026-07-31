export interface SocketSendMessageDto {
  conversationId: string;
  clientMessageId: string;
  messageMode?: 'ENCRYPTED' | 'CLEAR_TEXT';
  senderKeyId?: string;
  ciphertext?: string;
  nonceBase64?: string;
  senderSignatureBase64?: string;
  clearText?: string;
  handoffReplayOfMessageId?: string;
}

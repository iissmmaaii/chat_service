export interface SocketSendMessageDto {
  conversationId: string;
  clientMessageId: string;
  senderKeyId: string;
  ciphertext: string;
  nonceBase64: string;
  senderSignatureBase64: string;
}
export const MESSAGE_SIGNATURE_SERVICE = Symbol('MESSAGE_SIGNATURE_SERVICE');

export interface MessageSignatureService {
  sha256Base64(value: string): string;

  buildMessagePayload(params: {
    clientMessageId: string;
    conversationId: string;
    senderUserId: string;
    senderKeyId: string;
    ciphertextSha256: string;
    nonceBase64: string;
  }): string;

  verify(params: {
    publicKeyPem: string;
    payload: string;
    signatureBase64: string;
  }): boolean;
}

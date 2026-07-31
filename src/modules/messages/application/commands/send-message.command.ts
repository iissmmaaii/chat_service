export class SendMessageCommand {
  constructor(
    public readonly conversationId: string,
    public readonly senderUserId: string,
    public readonly senderKeyId: string,
    public readonly clientMessageId: string,
    public readonly ciphertext: string,
    public readonly nonceBase64: string,
    public readonly senderSignatureBase64: string,
    public readonly handoffReplayOfMessageId: string | null = null,
  ) {}
}

export class GetConversationMessagesQuery {
  constructor(
    public readonly conversationId: string,
    public readonly requesterUserId: string,
    public readonly limit: number,
    public readonly before?: Date,
  ) {}
}

export class CreatePrivateConversationCommand {
  constructor(
    public readonly creatorUserId: string,
    public readonly otherUserId: string,
  ) {}
}

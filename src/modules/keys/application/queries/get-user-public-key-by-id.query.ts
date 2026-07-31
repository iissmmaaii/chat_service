export class GetUserPublicKeyByIdQuery {
  constructor(
    public readonly userId: string,
    public readonly keyId: string,
  ) {}
}

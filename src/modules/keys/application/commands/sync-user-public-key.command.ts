export class SyncUserPublicKeyCommand {
  constructor(
    public readonly eventId: string,
    public readonly eventType: string,
    public readonly eventVersion: string,
    public readonly correlationId: string,
    public readonly userId: string,
    public readonly keyId: string,
    public readonly publicKeyHash: string,
    public readonly publicKeyPem: string,
  ) {}
}

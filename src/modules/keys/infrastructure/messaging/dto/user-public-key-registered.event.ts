export interface UserPublicKeyRegisteredEvent {
  eventId: string;
  eventType: string;
  eventVersion: string;
  correlationId: string;

  userId: string;
  keyId: string;

  publicKeyHash: string;
  publicKeyPem: string;
}

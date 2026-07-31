import { KeyStatus } from '../value-objects/key-status';

export class UserPublicKey {
  private constructor(
    private readonly id: string | null,
    private readonly eventId: string,
    private readonly userId: string,
    private readonly keyId: string,
    private readonly publicKeyHash: string,
    private readonly publicKeyPem: string,
    private readonly status: KeyStatus,
    private readonly createdAt?: Date,
    private readonly updatedAt?: Date,
  ) {}

  static createNew(params: {
    eventId: string;
    userId: string;
    keyId: string;
    publicKeyHash: string;
    publicKeyPem: string;
  }): UserPublicKey {
    return new UserPublicKey(
      null,
      params.eventId,
      params.userId,
      params.keyId,
      params.publicKeyHash,
      params.publicKeyPem,
      KeyStatus.ACTIVE,
    );
  }

  static fromPersistence(params: {
    id: string;
    eventId: string;
    userId: string;
    keyId: string;
    publicKeyHash: string;
    publicKeyPem: string;
    status: string;
    createdAt: Date;
    updatedAt: Date;
  }): UserPublicKey {
    return new UserPublicKey(
      params.id,
      params.eventId,
      params.userId,
      params.keyId,
      params.publicKeyHash,
      params.publicKeyPem,
      params.status as KeyStatus,
      params.createdAt,
      params.updatedAt,
    );
  }

  getId(): string | null {
    return this.id;
  }

  getEventId(): string {
    return this.eventId;
  }

  getUserId(): string {
    return this.userId;
  }

  getKeyId(): string {
    return this.keyId;
  }

  getPublicKeyHash(): string {
    return this.publicKeyHash;
  }

  getPublicKeyPem(): string {
    return this.publicKeyPem;
  }

  getStatus(): KeyStatus {
    return this.status;
  }

  isActive(): boolean {
    return this.status === KeyStatus.ACTIVE;
  }

  getCreatedAt(): Date | undefined {
    return this.createdAt;
  }

  getUpdatedAt(): Date | undefined {
    return this.updatedAt;
  }
}

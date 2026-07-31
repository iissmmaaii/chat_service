import { UserPublicKey } from '../entities/user-public-key.entity';

export const USER_PUBLIC_KEY_REPOSITORY = Symbol('USER_PUBLIC_KEY_REPOSITORY');

export interface UserPublicKeyRepository {
  upsert(userPublicKey: UserPublicKey): Promise<void>;

  findActiveByUserId(userId: string): Promise<UserPublicKey[]>;

  findActiveByUserIdAndKeyId(
    userId: string,
    keyId: string,
  ): Promise<UserPublicKey | null>;
}

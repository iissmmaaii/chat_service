import {
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  USER_PUBLIC_KEY_REPOSITORY,
} from '../../domain/repositories/user-public-key.repository';

import type {
  GetUserPublicKeyByIdQuery,
} from '../queries/get-user-public-key-by-id.query';

import type {
  UserPublicKey,
} from '../../domain/entities/user-public-key.entity';

import type {
  UserPublicKeyRepository,
} from '../../domain/repositories/user-public-key.repository';

@Injectable()
export class GetUserPublicKeyByIdUseCase {
  constructor(
    @Inject(USER_PUBLIC_KEY_REPOSITORY)
    private readonly userPublicKeyRepository:
      UserPublicKeyRepository,
  ) {}

  async execute(
    query: GetUserPublicKeyByIdQuery,
  ): Promise<UserPublicKey> {
    const key =
      await this.userPublicKeyRepository
        .findActiveByUserIdAndKeyId(
          query.userId,
          query.keyId,
        );

    if (!key) {
      throw new NotFoundException({
        message: 'Public key not found',
        errorCode: 'PUBLIC_KEY_NOT_FOUND',
      });
    }

    return key;
  }
}
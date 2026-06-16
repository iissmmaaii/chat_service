import {
  Inject,
  Injectable,
} from '@nestjs/common';

import {
  USER_PUBLIC_KEY_REPOSITORY,
} from '../../domain/repositories/user-public-key.repository';

import type {
  GetUserPublicKeysQuery,
} from '../queries/get-user-public-keys.query';

import type {
  UserPublicKey,
} from '../../domain/entities/user-public-key.entity';

import type {
  UserPublicKeyRepository,
} from '../../domain/repositories/user-public-key.repository';

@Injectable()
export class GetUserPublicKeysUseCase {
  constructor(
    @Inject(USER_PUBLIC_KEY_REPOSITORY)
    private readonly userPublicKeyRepository:
      UserPublicKeyRepository,
  ) {}

  async execute(
    query: GetUserPublicKeysQuery,
  ): Promise<UserPublicKey[]> {
    return this.userPublicKeyRepository.findActiveByUserId(
      query.userId,
    );
  }
}
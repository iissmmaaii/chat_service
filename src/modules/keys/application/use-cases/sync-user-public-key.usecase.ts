import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';

import { UserPublicKey } from '../../domain/entities/user-public-key.entity';

import {
  USER_PUBLIC_KEY_REPOSITORY,
} from '../../domain/repositories/user-public-key.repository';

import type {
  SyncUserPublicKeyCommand,
} from '../commands/sync-user-public-key.command';

import type {
  UserPublicKeyRepository,
} from '../../domain/repositories/user-public-key.repository';

@Injectable()
export class SyncUserPublicKeyUseCase {
  private readonly logger = new Logger(
    SyncUserPublicKeyUseCase.name,
  );

  constructor(
    @Inject(USER_PUBLIC_KEY_REPOSITORY)
    private readonly userPublicKeyRepository:
      UserPublicKeyRepository,
  ) {}

  async execute(
    command: SyncUserPublicKeyCommand,
  ): Promise<void> {
    this.validate(command);

    const userPublicKey = UserPublicKey.createNew({
      eventId: command.eventId,
      userId: command.userId,
      keyId: command.keyId,
      publicKeyHash: command.publicKeyHash,
      publicKeyPem: command.publicKeyPem,
    });

    await this.userPublicKeyRepository.upsert(
      userPublicKey,
    );

    this.logger.log(
      `USER_PUBLIC_KEY_SYNCED eventId=${command.eventId} userId=${command.userId} keyId=${command.keyId}`,
    );
  }

  private validate(
    command: SyncUserPublicKeyCommand,
  ): void {
    if (!command.eventId) {
      throw new BadRequestException({
        message: 'Missing eventId',
        errorCode: 'EVENT_ID_MISSING',
      });
    }

    if (!command.userId) {
      throw new BadRequestException({
        message: 'Missing userId',
        errorCode: 'USER_ID_MISSING',
      });
    }

    if (!command.keyId) {
      throw new BadRequestException({
        message: 'Missing keyId',
        errorCode: 'KEY_ID_MISSING',
      });
    }

    if (!command.publicKeyHash) {
      throw new BadRequestException({
        message: 'Missing publicKeyHash',
        errorCode: 'PUBLIC_KEY_HASH_MISSING',
      });
    }

    if (!command.publicKeyPem) {
      throw new BadRequestException({
        message: 'Missing publicKeyPem',
        errorCode: 'PUBLIC_KEY_PEM_MISSING',
      });
    }
  }
}
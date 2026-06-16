import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { UserPublicKey } from '../../domain/entities/user-public-key.entity';
import { UserPublicKeyRepository } from '../../domain/repositories/user-public-key.repository';
import { KeyStatus } from '../../domain/value-objects/key-status';
import { ChatUserPublicKeyOrmEntity } from './entities/chat-user-public-key.orm-entity';

@Injectable()
export class TypeOrmUserPublicKeyRepository
  implements UserPublicKeyRepository
{
  constructor(
    @InjectRepository(ChatUserPublicKeyOrmEntity)
    private readonly repository: Repository<ChatUserPublicKeyOrmEntity>,
  ) {}

  async upsert(userPublicKey: UserPublicKey): Promise<void> {
    await this.repository.upsert(
      {
        eventId: userPublicKey.getEventId(),
        userId: userPublicKey.getUserId(),
        keyId: userPublicKey.getKeyId(),
        publicKeyHash: userPublicKey.getPublicKeyHash(),
        publicKeyPem: userPublicKey.getPublicKeyPem(),
        status: userPublicKey.getStatus(),
      },
      {
        conflictPaths: ['userId', 'keyId'],
        skipUpdateIfNoValuesChanged: true,
      },
    );
  }

  async findActiveByUserId(userId: string): Promise<UserPublicKey[]> {
    const keys = await this.repository.find({
      where: { userId, status: KeyStatus.ACTIVE },
      order: { createdAt: 'DESC' },
    });

    return keys.map((key) => this.toDomain(key));
  }

  async findActiveByUserIdAndKeyId(
    userId: string,
    keyId: string,
  ): Promise<UserPublicKey | null> {
    const key = await this.repository.findOne({
      where: { userId, keyId, status: KeyStatus.ACTIVE },
    });

    return key ? this.toDomain(key) : null;
  }

  private toDomain(entity: ChatUserPublicKeyOrmEntity): UserPublicKey {
    return UserPublicKey.fromPersistence({
      id: entity.id,
      eventId: entity.eventId,
      userId: entity.userId,
      keyId: entity.keyId,
      publicKeyHash: entity.publicKeyHash,
      publicKeyPem: entity.publicKeyPem,
      status: entity.status,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    });
  }
}
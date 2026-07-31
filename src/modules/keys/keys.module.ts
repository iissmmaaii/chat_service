import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { PublicKeysController } from './api/public-keys.controller';
import { GetUserPublicKeyByIdUseCase } from './application/use-cases/get-user-public-key-by-id.usecase';
import { GetUserPublicKeysUseCase } from './application/use-cases/get-user-public-keys.usecase';
import { SyncUserPublicKeyUseCase } from './application/use-cases/sync-user-public-key.usecase';
import { USER_PUBLIC_KEY_REPOSITORY } from './domain/repositories/user-public-key.repository';
import { UserPublicKeyConsumer } from './infrastructure/messaging/user-public-key.consumer';
import { ChatUserPublicKeyOrmEntity } from './infrastructure/persistence/entities/chat-user-public-key.orm-entity';
import { TypeOrmUserPublicKeyRepository } from './infrastructure/persistence/typeorm-user-public-key.repository';
@Module({
  imports: [TypeOrmModule.forFeature([ChatUserPublicKeyOrmEntity])],
  controllers: [PublicKeysController],
  providers: [
    SyncUserPublicKeyUseCase,
    GetUserPublicKeysUseCase,
    GetUserPublicKeyByIdUseCase,
    UserPublicKeyConsumer,
    {
      provide: USER_PUBLIC_KEY_REPOSITORY,
      useClass: TypeOrmUserPublicKeyRepository,
    },
  ],
  exports: [
    SyncUserPublicKeyUseCase,
    GetUserPublicKeysUseCase,
    GetUserPublicKeyByIdUseCase,
    USER_PUBLIC_KEY_REPOSITORY,
  ],
})
export class KeysModule {}

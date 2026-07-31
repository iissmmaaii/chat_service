import {
  BadRequestException,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Consumer, Kafka } from 'kafkajs';

import { SyncUserPublicKeyCommand } from '../../application/commands/sync-user-public-key.command';
import { SyncUserPublicKeyUseCase } from '../../application/use-cases/sync-user-public-key.usecase';
import { UserPublicKeyRegisteredEvent } from './dto/user-public-key-registered.event';

@Injectable()
export class UserPublicKeyConsumer implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(UserPublicKeyConsumer.name);
  private consumer: Consumer | null = null;

  constructor(
    private readonly configService: ConfigService,
    private readonly syncUserPublicKeyUseCase: SyncUserPublicKeyUseCase,
  ) {}

  async onModuleInit(): Promise<void> {
    const brokers = this.configService
      .getOrThrow<string>('KAFKA_BROKERS')
      .split(',')
      .map((broker) => broker.trim());

    const clientId = this.configService.getOrThrow<string>('KAFKA_CLIENT_ID');
    const groupId = this.configService.getOrThrow<string>('KAFKA_GROUP_ID');
    const topic = this.configService.getOrThrow<string>(
      'KAFKA_USER_PUBLIC_KEY_TOPIC',
    );

    const kafka = new Kafka({ clientId, brokers });

    this.consumer = kafka.consumer({ groupId });

    await this.consumer.connect();
    await this.consumer.subscribe({ topic, fromBeginning: false });

    await this.consumer.run({
      eachMessage: async ({ topic, partition, message }) => {
        const payload = message.value?.toString('utf8');

        if (!payload) {
          this.logger.warn('KAFKA_EMPTY_USER_PUBLIC_KEY_EVENT');
          return;
        }

        try {
          const normalizedPayload = this.normalizePayload(payload);
          const event = JSON.parse(
            normalizedPayload,
          ) as UserPublicKeyRegisteredEvent;

          this.validateEvent(event);

          await this.syncUserPublicKeyUseCase.execute(
            new SyncUserPublicKeyCommand(
              event.eventId,
              event.eventType,
              event.eventVersion,
              event.correlationId,
              event.userId,
              event.keyId,
              event.publicKeyHash,
              event.publicKeyPem,
            ),
          );

          this.logger.log(
            `KAFKA_USER_PUBLIC_KEY_EVENT_PROCESSED topic=${topic} partition=${partition} offset=${message.offset} eventId=${event.eventId} userId=${event.userId}`,
          );
        } catch (error) {
          this.logger.error(
            `KAFKA_USER_PUBLIC_KEY_EVENT_FAILED payload=${payload}`,
            error instanceof Error ? error.stack : String(error),
          );

          throw error;
        }
      },
    });

    this.logger.log(
      `KAFKA_USER_PUBLIC_KEY_CONSUMER_STARTED topic=${topic} groupId=${groupId}`,
    );
  }

  async onModuleDestroy(): Promise<void> {
    if (this.consumer) {
      await this.consumer.disconnect();
      this.logger.log('KAFKA_USER_PUBLIC_KEY_CONSUMER_DISCONNECTED');
    }
  }

  private normalizePayload(payload: string): string {
    const trimmed = payload.trim();

    if (trimmed.startsWith('"')) {
      const parsed: unknown = JSON.parse(trimmed);
      if (typeof parsed !== 'string') {
        throw new BadRequestException({
          message: 'Kafka payload must decode to a string',
          errorCode: 'INVALID_KAFKA_PAYLOAD',
        });
      }
      return parsed;
    }

    return trimmed;
  }

  private validateEvent(event: UserPublicKeyRegisteredEvent): void {
    if (!event.eventId) {
      throw new BadRequestException({
        message: 'Missing eventId',
        errorCode: 'EVENT_ID_MISSING',
      });
    }

    if (!event.userId) {
      throw new BadRequestException({
        message: 'Missing userId',
        errorCode: 'USER_ID_MISSING',
      });
    }

    if (!event.keyId) {
      throw new BadRequestException({
        message: 'Missing keyId',
        errorCode: 'KEY_ID_MISSING',
      });
    }

    if (!event.publicKeyHash) {
      throw new BadRequestException({
        message: 'Missing publicKeyHash',
        errorCode: 'PUBLIC_KEY_HASH_MISSING',
      });
    }

    if (!event.publicKeyPem) {
      throw new BadRequestException({
        message: 'Missing publicKeyPem',
        errorCode: 'PUBLIC_KEY_PEM_MISSING',
      });
    }
  }
}

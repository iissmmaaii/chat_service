import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  DataSource,
  IsNull,
  Repository,
} from 'typeorm';

import { Conversation } from '../../domain/entities/conversation.entity';
import type { ConversationRepository } from '../../domain/repositories/conversation.repository';
import { ConversationStatus } from '../../domain/value-objects/conversation-status';
import { ConversationType } from '../../domain/value-objects/conversation-type';
import { ParticipantRole } from '../../domain/value-objects/participant-role';
import { ConversationOrmEntity } from './entities/conversation.orm-entity';
import { ConversationParticipantOrmEntity } from './entities/conversation-participant.orm-entity';

@Injectable()
export class TypeOrmConversationRepository
  implements ConversationRepository
{
  constructor(
    private readonly dataSource: DataSource,

    @InjectRepository(ConversationOrmEntity)
    private readonly conversationRepository: Repository<ConversationOrmEntity>,

    @InjectRepository(ConversationParticipantOrmEntity)
    private readonly participantRepository: Repository<ConversationParticipantOrmEntity>,
  ) {}

  async createPrivateConversation(params: {
    creatorUserId: string;
    otherUserId: string;
  }): Promise<Conversation> {
    const pairKey = Conversation.createPairKey(
      params.creatorUserId,
      params.otherUserId,
    );

    const existing = await this.conversationRepository.findOne({
      where: {
        pairKey,
      },
    });

    if (existing) {
      return this.toDomain(existing);
    }

    return this.dataSource.transaction(async (manager) => {
      const conversation = manager.create(ConversationOrmEntity, {
        type: ConversationType.PRIVATE,
        status: ConversationStatus.ACTIVE,
        createdByUserId: params.creatorUserId,
        pairKey,
        lastMessageAt: null,
      });

      const savedConversation = await manager.save(conversation);

      const creatorParticipant = manager.create(
        ConversationParticipantOrmEntity,
        {
          conversationId: savedConversation.id,
          userId: params.creatorUserId,
          role: ParticipantRole.MEMBER,
          leftAt: null,
        },
      );

      const otherParticipant = manager.create(
        ConversationParticipantOrmEntity,
        {
          conversationId: savedConversation.id,
          userId: params.otherUserId,
          role: ParticipantRole.MEMBER,
          leftAt: null,
        },
      );

      await manager.save([
        creatorParticipant,
        otherParticipant,
      ]);

      return this.toDomain(savedConversation);
    });
  }

  async findMyConversations(
    userId: string,
  ): Promise<Conversation[]> {
    const conversations = await this.conversationRepository
      .createQueryBuilder('conversation')
      .innerJoin(
        ConversationParticipantOrmEntity,
        'participant',
        'participant.conversation_id = conversation.id',
      )
      .where('participant.user_id = :userId', {
        userId,
      })
      .andWhere('participant.left_at IS NULL')
      .orderBy(
        'conversation.last_message_at',
        'DESC',
        'NULLS LAST',
      )
      .addOrderBy(
        'conversation.created_at',
        'DESC',
      )
      .getMany();

    return conversations.map((conversation) =>
      this.toDomain(conversation),
    );
  }

  async findById(
    conversationId: string,
  ): Promise<Conversation | null> {
    const conversation =
      await this.conversationRepository.findOne({
        where: {
          id: conversationId,
        },
      });

    return conversation
      ? this.toDomain(conversation)
      : null;
  }

  async isParticipant(
    conversationId: string,
    userId: string,
  ): Promise<boolean> {
    const count = await this.participantRepository.count({
      where: {
        conversationId,
        userId,
        leftAt: IsNull(),
      },
    });

    return count > 0;
  }

  async getParticipantUserIds(
    conversationId: string,
  ): Promise<string[]> {
    const participants =
      await this.participantRepository.find({
        where: {
          conversationId,
          leftAt: IsNull(),
        },
        order: {
          joinedAt: 'ASC',
        },
      });

    return participants.map(
      (participant) => participant.userId,
    );
  }

  async touchLastMessageAt(
    conversationId: string,
  ): Promise<void> {
    await this.conversationRepository.update(
      {
        id: conversationId,
      },
      {
        lastMessageAt: new Date(),
      },
    );
  }

  private toDomain(
    entity: ConversationOrmEntity,
  ): Conversation {
    return Conversation.fromPersistence({
      id: entity.id,
      type: entity.type,
      status: entity.status,
      createdByUserId: entity.createdByUserId,
      pairKey: entity.pairKey,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
      lastMessageAt: entity.lastMessageAt,
    });
  }
}
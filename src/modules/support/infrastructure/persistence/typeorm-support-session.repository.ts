import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Not, Repository } from 'typeorm';

import { SupportSessionRepository } from '../../domain/repositories/support-session.repository';
import { SupportSessionState } from '../../domain/value-objects/support-session-state';
import { SupportSessionOrmEntity } from './entities/support-session.orm-entity';

@Injectable()
export class TypeOrmSupportSessionRepository implements SupportSessionRepository {
  constructor(
    @InjectRepository(SupportSessionOrmEntity)
    private readonly repository: Repository<SupportSessionOrmEntity>,
  ) {}

  async create(params: {
    conversationId: string;
    customerUserId: string;
    botUserId: string;
    state: string;
  }): Promise<SupportSessionOrmEntity> {
    const entity = this.repository.create({
      conversationId: params.conversationId,
      customerUserId: params.customerUserId,
      botUserId: params.botUserId,
      assignedAdminUserId: null,
      state: params.state,
      handoffReason: null,
      lastAiConfidence: null,
      aiSummary: null,
      handoffSourceClientMessageId: null,
      handoffSourceMessageId: null,
      closedAt: null,
    });

    return this.repository.save(entity);
  }

  async findByConversationId(
    conversationId: string,
  ): Promise<SupportSessionOrmEntity | null> {
    return this.repository.findOne({ where: { conversationId } });
  }

  async findOpenByCustomerUserId(
    customerUserId: string,
  ): Promise<SupportSessionOrmEntity | null> {
    return this.repository.findOne({
      where: {
        customerUserId,
        state: Not(SupportSessionState.CLOSED),
        closedAt: IsNull(),
      },
      order: { updatedAt: 'DESC' },
    });
  }

  async activateAdmin(params: {
    conversationId: string;
    assignedAdminUserId: string;
    handoffReason: string | null;
    lastAiConfidence: number | null;
    aiSummary: string | null;
    handoffSourceClientMessageId: string;
    handoffSourceMessageId: string;
  }): Promise<SupportSessionOrmEntity> {
    await this.repository.update(
      { conversationId: params.conversationId },
      {
        state: SupportSessionState.ADMIN_ACTIVE,
        assignedAdminUserId: params.assignedAdminUserId,
        handoffReason: params.handoffReason,
        lastAiConfidence: params.lastAiConfidence,
        aiSummary: params.aiSummary,
        handoffSourceClientMessageId: params.handoffSourceClientMessageId,
        handoffSourceMessageId: params.handoffSourceMessageId,
      },
    );

    const updated = await this.findByConversationId(params.conversationId);

    if (!updated) {
      throw new NotFoundException({
        message: 'Support session not found',
        errorCode: 'SUPPORT_SESSION_NOT_FOUND',
      });
    }

    return updated;
  }
}

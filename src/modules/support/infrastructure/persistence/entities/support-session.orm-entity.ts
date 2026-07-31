import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { ConversationOrmEntity } from '../../../../conversations/infrastructure/persistence/entities/conversation.orm-entity';

@Entity({ name: 'chat_support_sessions' })
@Index('idx_chat_support_sessions_customer_user_id', ['customerUserId'])
@Index('idx_chat_support_sessions_state', ['state'])
@Index('idx_chat_support_sessions_assigned_admin_user_id', [
  'assignedAdminUserId',
])
export class SupportSessionOrmEntity {
  @PrimaryGeneratedColumn('uuid', {
    name: 'id',
    primaryKeyConstraintName: 'pk_chat_support_sessions',
  })
  id!: string;

  @Column({ name: 'conversation_id', type: 'uuid', unique: true })
  conversationId!: string;

  @Column({ name: 'customer_user_id', type: 'uuid' })
  customerUserId!: string;

  @Column({ name: 'bot_user_id', type: 'uuid' })
  botUserId!: string;

  @Column({ name: 'assigned_admin_user_id', type: 'uuid', nullable: true })
  assignedAdminUserId!: string | null;

  @Column({ name: 'state', type: 'varchar', length: 30 })
  state!: string;

  @Column({
    name: 'handoff_reason',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  handoffReason!: string | null;

  @Column({
    name: 'last_ai_confidence',
    type: 'double precision',
    nullable: true,
  })
  lastAiConfidence!: number | null;

  @Column({ name: 'ai_summary', type: 'text', nullable: true })
  aiSummary!: string | null;

  @Column({
    name: 'handoff_source_client_message_id',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  handoffSourceClientMessageId!: string | null;

  @Column({ name: 'handoff_source_message_id', type: 'uuid', nullable: true })
  handoffSourceMessageId!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @Column({ name: 'closed_at', type: 'timestamptz', nullable: true })
  closedAt!: Date | null;

  @OneToOne(() => ConversationOrmEntity, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'conversation_id',
    foreignKeyConstraintName: 'fk_chat_support_sessions_conversation',
  })
  conversation!: ConversationOrmEntity;
}

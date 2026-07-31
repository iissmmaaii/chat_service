import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';

import { ConversationOrmEntity } from './conversation.orm-entity';

@Entity({ name: 'chat_conversation_participants' })
@Unique('uk_chat_conversation_participants_conversation_user', [
  'conversationId',
  'userId',
])
@Index('idx_chat_conversation_participants_user_id', ['userId'])
@Index('idx_chat_conversation_participants_conversation_id', ['conversationId'])
export class ConversationParticipantOrmEntity {
  @PrimaryGeneratedColumn('uuid', {
    name: 'id',
    primaryKeyConstraintName: 'pk_chat_conversation_participants',
  })
  id!: string;

  @Column({ name: 'conversation_id', type: 'uuid' })
  conversationId!: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @Column({ name: 'role', type: 'varchar', length: 30 })
  role!: string;

  @CreateDateColumn({ name: 'joined_at', type: 'timestamptz' })
  joinedAt!: Date;

  @Column({ name: 'left_at', type: 'timestamptz', nullable: true })
  leftAt!: Date | null;

  @ManyToOne(
    () => ConversationOrmEntity,
    (conversation) => conversation.participants,
    { onDelete: 'CASCADE' },
  )
  @JoinColumn({
    name: 'conversation_id',
    foreignKeyConstraintName: 'fk_chat_conversation_participants_conversation',
  })
  conversation!: ConversationOrmEntity;
}

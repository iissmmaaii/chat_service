import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';

import { ConversationParticipantOrmEntity } from './conversation-participant.orm-entity';

@Entity({ name: 'chat_conversations' })
@Unique('uk_chat_conversations_pair_key', ['pairKey'])
@Index('idx_chat_conversations_status', ['status'])
@Index('idx_chat_conversations_created_by_user_id', ['createdByUserId'])
@Index('idx_chat_conversations_last_message_at', ['lastMessageAt'])
export class ConversationOrmEntity {
  @PrimaryGeneratedColumn('uuid', {
    name: 'id',
    primaryKeyConstraintName: 'pk_chat_conversations',
  })
  id!: string;

  @Column({ name: 'type', type: 'varchar', length: 30 })
  type!: string;

  @Column({ name: 'status', type: 'varchar', length: 30 })
  status!: string;

  @Column({ name: 'created_by_user_id', type: 'uuid' })
  createdByUserId!: string;

  @Column({ name: 'pair_key', type: 'varchar', length: 100, nullable: true })
  pairKey!: string | null;

  @Column({ name: 'last_message_at', type: 'timestamptz', nullable: true })
  lastMessageAt!: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @OneToMany(
    () => ConversationParticipantOrmEntity,
    (participant) => participant.conversation,
  )
  participants!: ConversationParticipantOrmEntity[];
}

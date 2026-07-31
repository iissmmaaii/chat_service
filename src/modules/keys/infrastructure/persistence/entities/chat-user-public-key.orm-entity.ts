import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';

@Entity({ name: 'chat_user_public_keys' })
@Unique('uk_chat_user_public_keys_event_id', ['eventId'])
@Unique('uk_chat_user_public_keys_user_key', ['userId', 'keyId'])
@Index('idx_chat_user_public_keys_user_id', ['userId'])
@Index('idx_chat_user_public_keys_status', ['status'])
@Index('idx_chat_user_public_keys_created_at', ['createdAt'])
export class ChatUserPublicKeyOrmEntity {
  @PrimaryGeneratedColumn('uuid', {
    name: 'id',
    primaryKeyConstraintName: 'pk_chat_user_public_keys',
  })
  id!: string;

  @Column({ name: 'event_id', type: 'varchar', length: 100 })
  eventId!: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @Column({ name: 'key_id', type: 'uuid' })
  keyId!: string;

  @Column({ name: 'public_key_hash', type: 'varchar', length: 128 })
  publicKeyHash!: string;

  @Column({ name: 'public_key_pem', type: 'text' })
  publicKeyPem!: string;

  @Column({ name: 'status', type: 'varchar', length: 30, default: 'ACTIVE' })
  status!: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}

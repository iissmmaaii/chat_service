import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';

@Entity({ name: 'chat_messages' })
@Unique('uk_chat_messages_sender_client_message', [
  'senderUserId',
  'clientMessageId',
])
@Index('idx_chat_messages_conversation_id_created_at', [
  'conversationId',
  'createdAt',
])
@Index('idx_chat_messages_sender_user_id', ['senderUserId'])
@Index('idx_chat_messages_message_mode', ['messageMode'])
export class ChatMessageOrmEntity {
  @PrimaryGeneratedColumn('uuid', {
    name: 'id',
    primaryKeyConstraintName: 'pk_chat_messages',
  })
  id!: string;

  @Column({ name: 'conversation_id', type: 'uuid' })
  conversationId!: string;

  @Column({ name: 'sender_user_id', type: 'uuid' })
  senderUserId!: string;

  @Column({ name: 'sender_key_id', type: 'uuid', nullable: true })
  senderKeyId!: string | null;

  @Column({ name: 'client_message_id', type: 'varchar', length: 100 })
  clientMessageId!: string;

  @Column({
    name: 'message_mode',
    type: 'varchar',
    length: 30,
    default: 'ENCRYPTED',
  })
  messageMode!: string;

  @Column({ name: 'ciphertext', type: 'text', nullable: true })
  ciphertext!: string | null;

  @Column({
    name: 'ciphertext_sha256',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  ciphertextSha256!: string | null;

  @Column({
    name: 'nonce_base64',
    type: 'varchar',
    length: 200,
    nullable: true,
  })
  nonceBase64!: string | null;

  @Column({ name: 'sender_signature_base64', type: 'text', nullable: true })
  senderSignatureBase64!: string | null;

  @Column({ name: 'clear_text', type: 'text', nullable: true })
  clearText!: string | null;

  @Column({
    name: 'handoff_replay_of_message_id',
    type: 'uuid',
    nullable: true,
  })
  handoffReplayOfMessageId!: string | null;

  @Column({ name: 'status', type: 'varchar', length: 30 })
  status!: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}

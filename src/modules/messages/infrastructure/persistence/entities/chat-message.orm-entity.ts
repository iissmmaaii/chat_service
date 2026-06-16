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

  @Column({ name: 'sender_key_id', type: 'uuid' })
  senderKeyId!: string;

  @Column({ name: 'client_message_id', type: 'varchar', length: 100 })
  clientMessageId!: string;

  @Column({ name: 'ciphertext', type: 'text' })
  ciphertext!: string;

  @Column({ name: 'ciphertext_sha256', type: 'varchar', length: 100 })
  ciphertextSha256!: string;

  @Column({ name: 'nonce_base64', type: 'varchar', length: 200 })
  nonceBase64!: string;

  @Column({ name: 'sender_signature_base64', type: 'text' })
  senderSignatureBase64!: string;

  @Column({ name: 'status', type: 'varchar', length: 30 })
  status!: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
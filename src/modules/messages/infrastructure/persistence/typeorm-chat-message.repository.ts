import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, Repository } from 'typeorm';

import { ChatMessage } from '../../domain/entites/chat-message.entity';
import { ChatMessageRepository } from '../../domain/repositories/chat-message.repository';
import { ChatMessageOrmEntity } from './entities/chat-message.orm-entity';

@Injectable()
export class TypeOrmChatMessageRepository implements ChatMessageRepository {
  constructor(
    @InjectRepository(ChatMessageOrmEntity)
    private readonly repository: Repository<ChatMessageOrmEntity>,
  ) {}

  async save(message: ChatMessage): Promise<ChatMessage> {
    const entity = this.repository.create({
      conversationId: message.getConversationId(),
      senderUserId: message.getSenderUserId(),
      senderKeyId: message.getSenderKeyIdOrNull(),
      clientMessageId: message.getClientMessageId(),
      messageMode: message.getMessageMode(),
      ciphertext: message.getCiphertextOrNull(),
      ciphertextSha256: message.getCiphertextSha256OrNull(),
      nonceBase64: message.getNonceBase64OrNull(),
      senderSignatureBase64: message.getSenderSignatureBase64OrNull(),
      clearText: message.getClearTextOrNull(),
      handoffReplayOfMessageId: message.getHandoffReplayOfMessageId(),
      status: message.getStatus(),
    });

    const saved = await this.repository.save(entity);

    return this.toDomain(saved);
  }

  async findByConversationId(params: {
    conversationId: string;
    limit: number;
    before?: Date;
  }): Promise<ChatMessage[]> {
    const messages = await this.repository.find({
      where: {
        conversationId: params.conversationId,
        ...(params.before ? { createdAt: LessThan(params.before) } : {}),
      },
      order: { createdAt: 'DESC' },
      take: params.limit,
    });

    return messages.reverse().map((message) => this.toDomain(message));
  }

  private toDomain(entity: ChatMessageOrmEntity): ChatMessage {
    return ChatMessage.fromPersistence({
      id: entity.id,
      conversationId: entity.conversationId,
      senderUserId: entity.senderUserId,
      senderKeyId: entity.senderKeyId,
      clientMessageId: entity.clientMessageId,
      ciphertext: entity.ciphertext,
      ciphertextSha256: entity.ciphertextSha256,
      nonceBase64: entity.nonceBase64,
      senderSignatureBase64: entity.senderSignatureBase64,
      clearText: entity.clearText,
      messageMode: entity.messageMode,
      status: entity.status,
      handoffReplayOfMessageId: entity.handoffReplayOfMessageId,
      createdAt: entity.createdAt,
    });
  }
}

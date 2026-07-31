import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { CONVERSATION_REPOSITORY } from '../../../conversations/domain/repositories/conversation.repository';
import type { ConversationRepository } from '../../../conversations/domain/repositories/conversation.repository';
import { USER_PUBLIC_KEY_REPOSITORY } from '../../../keys/domain/repositories/user-public-key.repository';
import type { UserPublicKeyRepository } from '../../../keys/domain/repositories/user-public-key.repository';
import type { SendMessageCommand } from '../commands/send-message.command';
import { ChatMessage } from '../../domain/entites/chat-message.entity';
import { CHAT_MESSAGE_REPOSITORY } from '../../domain/repositories/chat-message.repository';
import type { ChatMessageRepository } from '../../domain/repositories/chat-message.repository';
import { MESSAGE_SIGNATURE_SERVICE } from '../../domain/services/message-signature.service';
import type { MessageSignatureService } from '../../domain/services/message-signature.service';

@Injectable()
export class SendMessageUseCase {
  constructor(
    @Inject(CHAT_MESSAGE_REPOSITORY)
    private readonly chatMessageRepository: ChatMessageRepository,

    @Inject(CONVERSATION_REPOSITORY)
    private readonly conversationRepository: ConversationRepository,

    @Inject(USER_PUBLIC_KEY_REPOSITORY)
    private readonly userPublicKeyRepository: UserPublicKeyRepository,

    @Inject(MESSAGE_SIGNATURE_SERVICE)
    private readonly messageSignatureService: MessageSignatureService,
  ) {}

  async execute(command: SendMessageCommand): Promise<ChatMessage> {
    await this.validateMembership(command.conversationId, command.senderUserId);

    const senderKey =
      await this.userPublicKeyRepository.findActiveByUserIdAndKeyId(
        command.senderUserId,
        command.senderKeyId,
      );

    if (!senderKey) {
      throw new NotFoundException({
        message: 'Sender public key not found',
        errorCode: 'SENDER_PUBLIC_KEY_NOT_FOUND',
      });
    }

    const ciphertextSha256 = this.messageSignatureService.sha256Base64(
      command.ciphertext,
    );

    const payload = this.messageSignatureService.buildMessagePayload({
      clientMessageId: command.clientMessageId,
      conversationId: command.conversationId,
      senderUserId: command.senderUserId,
      senderKeyId: command.senderKeyId,
      ciphertextSha256,
      nonceBase64: command.nonceBase64,
    });

    const signatureValid = this.messageSignatureService.verify({
      publicKeyPem: senderKey.getPublicKeyPem(),
      payload,
      signatureBase64: command.senderSignatureBase64,
    });

    if (!signatureValid) {
      throw new UnauthorizedException({
        message: 'Invalid message signature',
        errorCode: 'MESSAGE_SIGNATURE_INVALID',
      });
    }

    const message = ChatMessage.createEncrypted({
      conversationId: command.conversationId,
      senderUserId: command.senderUserId,
      senderKeyId: command.senderKeyId,
      clientMessageId: command.clientMessageId,
      ciphertext: command.ciphertext,
      ciphertextSha256,
      nonceBase64: command.nonceBase64,
      senderSignatureBase64: command.senderSignatureBase64,
      handoffReplayOfMessageId: command.handoffReplayOfMessageId,
    });

    const savedMessage = await this.chatMessageRepository.save(message);

    await this.conversationRepository.touchLastMessageAt(
      command.conversationId,
    );

    return savedMessage;
  }

  async executeClearText(params: {
    conversationId: string;
    senderUserId: string;
    clientMessageId: string;
    clearText: string;
    handoffReplayOfMessageId?: string | null;
  }): Promise<ChatMessage> {
    await this.validateMembership(params.conversationId, params.senderUserId);

    const cleanText = params.clearText.trim();

    if (!cleanText) {
      throw new BadRequestException({
        message: 'Clear text message cannot be empty',
        errorCode: 'CLEAR_TEXT_MESSAGE_EMPTY',
      });
    }

    const message = ChatMessage.createClearText({
      conversationId: params.conversationId,
      senderUserId: params.senderUserId,
      clientMessageId: params.clientMessageId,
      clearText: cleanText,
      handoffReplayOfMessageId: params.handoffReplayOfMessageId ?? null,
    });

    const savedMessage = await this.chatMessageRepository.save(message);

    await this.conversationRepository.touchLastMessageAt(params.conversationId);

    return savedMessage;
  }

  private async validateMembership(
    conversationId: string,
    userId: string,
  ): Promise<void> {
    const conversation =
      await this.conversationRepository.findById(conversationId);

    if (!conversation) {
      throw new NotFoundException({
        message: 'Conversation not found',
        errorCode: 'CONVERSATION_NOT_FOUND',
      });
    }

    const isParticipant = await this.conversationRepository.isParticipant(
      conversationId,
      userId,
    );

    if (!isParticipant) {
      throw new BadRequestException({
        message: 'Sender is not participant in this conversation',
        errorCode: 'SENDER_NOT_CONVERSATION_MEMBER',
      });
    }
  }
}

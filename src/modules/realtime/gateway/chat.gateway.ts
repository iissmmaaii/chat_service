import { BadRequestException, Inject, Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';

import { JwtUserResolver } from '../../auth/infrastructure/jwt-user.resolver';
import { CONVERSATION_REPOSITORY } from '../../conversations/domain/repositories/conversation.repository';
import type { ConversationRepository } from '../../conversations/domain/repositories/conversation.repository';
import { ConversationType } from '../../conversations/domain/value-objects/conversation-type';
import { SendMessageCommand } from '../../messages/application/commands/send-message.command';
import { SendMessageUseCase } from '../../messages/application/use-cases/send-message.usecase';
import { MessageResponseDto } from '../../messages/api/dto/message-response.dto';
import { SupportAiOrchestratorService } from '../../support/application/services/support-ai-orchestrator.service';
import { SUPPORT_SESSION_REPOSITORY } from '../../support/domain/repositories/support-session.repository';
import type { SupportSessionRepository } from '../../support/domain/repositories/support-session.repository';
import { SupportSessionState } from '../../support/domain/value-objects/support-session-state';
import type { SocketCallDto } from '../dto/socket-call.dto';
import type { SocketSendMessageDto } from '../dto/socket-send-message.dto';
import type { SocketTypingDto } from '../dto/socket-typing.dto';

type SocketUser = { userId: string; role?: string; email?: string };
type AuthenticatedSocket = Socket;
type AuthenticatedSocketData = { user?: SocketUser };

@WebSocketGateway({
  namespace: '/chat',
  path: '/api/chat/socket.io',
  cors: { origin: true, credentials: true },
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(ChatGateway.name);

  @WebSocketServer()
  private readonly server!: Server;

  constructor(
    private readonly jwtUserResolver: JwtUserResolver,
    private readonly sendMessageUseCase: SendMessageUseCase,
    private readonly supportAiOrchestratorService: SupportAiOrchestratorService,

    @Inject(CONVERSATION_REPOSITORY)
    private readonly conversationRepository: ConversationRepository,

    @Inject(SUPPORT_SESSION_REPOSITORY)
    private readonly supportSessionRepository: SupportSessionRepository,
  ) {}

  async handleConnection(client: AuthenticatedSocket): Promise<void> {
    try {
      const token = this.extractToken(client);
      this.logger.log(
        `SOCKET_CONNECT_ATTEMPT socketId=${client.id} tokenLength=${token.length} hasAuthToken=${!!client.handshake.auth?.token} hasHeaderAuth=${!!client.handshake.headers.authorization}`,
      );

      const user = await this.jwtUserResolver.resolve(token);
      this.socketData(client).user = user;
      await client.join(this.userRoom(user.userId));

      this.logger.log(
        `SOCKET_CONNECTED socketId=${client.id} userId=${user.userId}`,
      );
      client.emit('connected', { success: true, userId: user.userId });
    } catch (error) {
      const message = this.extractErrorMessage(error);
      const stack = error instanceof Error ? error.stack : undefined;
      this.logger.error(
        `SOCKET_AUTH_FAILED socketId=${client.id} error=${message}`,
        stack,
      );
      client.emit('unauthorized', { success: false, message });
      client.disconnect(true);
    }
  }

  handleDisconnect(client: AuthenticatedSocket): void {
    this.logger.log(
      `SOCKET_DISCONNECTED socketId=${client.id} userId=${this.socketData(client).user?.userId ?? 'UNKNOWN'}`,
    );
  }

  @SubscribeMessage('conversation:join')
  async joinConversation(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() body: { conversationId: string },
  ): Promise<void> {
    const user = this.requireSocketUser(client);
    await this.ensureParticipant(body.conversationId, user.userId);
    await client.join(this.conversationRoom(body.conversationId));
    client.emit('conversation:joined', { conversationId: body.conversationId });
    this.logger.log(
      `SOCKET_CONVERSATION_JOINED socketId=${client.id} userId=${user.userId} conversationId=${body.conversationId}`,
    );
  }

  @SubscribeMessage('message:send')
  async sendMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() body: SocketSendMessageDto,
  ): Promise<void> {
    const user = this.requireSocketUser(client);
    await this.ensureParticipant(body.conversationId, user.userId);

    const conversation = await this.conversationRepository.findById(
      body.conversationId,
    );
    if (!conversation) throw new BadRequestException('Conversation not found');

    if (conversation.getType() === ConversationType.SUPPORT) {
      await this.handleSupportMessage({ client, user, body });
      return;
    }

    await this.handleEncryptedConversationMessage({ user, body });
  }

  private async handleSupportMessage(params: {
    client: AuthenticatedSocket;
    user: SocketUser;
    body: SocketSendMessageDto;
  }): Promise<void> {
    const { user, body } = params;
    const supportSession =
      await this.supportSessionRepository.findByConversationId(
        body.conversationId,
      );

    if (!supportSession) {
      throw new BadRequestException({
        message: 'Support session not found',
        errorCode: 'SUPPORT_SESSION_NOT_FOUND',
      });
    }

    if (
      String(supportSession.state) === String(SupportSessionState.BOT_ACTIVE)
    ) {
      if (body.messageMode !== 'CLEAR_TEXT') {
        throw new BadRequestException({
          message: 'Support bot messages must be clear text while BOT_ACTIVE',
          errorCode: 'SUPPORT_BOT_REQUIRES_CLEAR_TEXT',
        });
      }

      const clearText = body.clearText?.trim() ?? '';
      if (!clearText) {
        throw new BadRequestException({
          message: 'Clear text message is required',
          errorCode: 'CLEAR_TEXT_REQUIRED',
        });
      }

      const userMessage = await this.sendMessageUseCase.executeClearText({
        conversationId: body.conversationId,
        senderUserId: user.userId,
        clientMessageId: body.clientMessageId,
        clearText,
      });

      const userResponse = MessageResponseDto.fromDomain(userMessage);
      this.emitToUsers(
        [supportSession.customerUserId],
        'message:new',
        userResponse,
      );

      const aiResult =
        await this.supportAiOrchestratorService.processBotMessage({
          conversationId: body.conversationId,
          customerUserId: supportSession.customerUserId,
          userMessageId: userMessage.getId()!,
          userClientMessageId: body.clientMessageId,
          clearText,
        });

      const botResponse = MessageResponseDto.fromDomain(aiResult.botMessage);
      this.emitToUsers(
        [supportSession.customerUserId],
        'message:new',
        botResponse,
      );

      if (aiResult.handoff && aiResult.assignedAdminUserId) {
        const statePayload = {
          conversationId: body.conversationId,
          state: SupportSessionState.ADMIN_ACTIVE,
          assignedAdminUserId: aiResult.assignedAdminUserId,
          botUserId: supportSession.botUserId,
          handoffReason: aiResult.handoffReason,
          confidence: aiResult.confidence,
          adminSummary: aiResult.adminSummary,
          // The first user question was sent to the bot as clear text so RAG can answer.
          // After handoff we ask the customer's app to re-encrypt that same question
          // for the assigned admin. The admin sees readable text only after local
          // decryption on the admin device; the server stores the replay as ENCRYPTED.
          reencryptRequired: true,
          sourceClientMessageId: body.clientMessageId,
          sourceMessageId: userMessage.getId(),
          message:
            'تم تحويلك إلى موظف دعم. من الآن سيتم تشفير الرسائل مع الموظف.',
        };

        this.emitToUsers(
          [supportSession.customerUserId],
          'support:state_changed',
          statePayload,
        );

        this.emitToUsers(
          [aiResult.assignedAdminUserId],
          'support:assigned_directly',
          {
            conversationId: body.conversationId,
            customerUserId: supportSession.customerUserId,
            assignedAdminUserId: aiResult.assignedAdminUserId,
            handoffReason: aiResult.handoffReason,
            confidence: aiResult.confidence,
            adminSummary: aiResult.adminSummary,
            sourceClientMessageId: body.clientMessageId,
            sourceMessageId: userMessage.getId(),
            state: SupportSessionState.ADMIN_ACTIVE,
          },
        );
      }

      return;
    }

    if (
      String(supportSession.state) === String(SupportSessionState.ADMIN_ACTIVE)
    ) {
      if (body.messageMode !== 'ENCRYPTED') {
        throw new BadRequestException({
          message: 'Support messages must be encrypted after admin handoff',
          errorCode: 'SUPPORT_ADMIN_REQUIRES_ENCRYPTED_MESSAGE',
        });
      }

      const message = await this.saveEncryptedMessageFromSocket(
        user.userId,
        body,
      );
      const response = MessageResponseDto.fromDomain(message);

      const recipients = [
        supportSession.customerUserId,
        supportSession.assignedAdminUserId,
      ].filter((id): id is string => !!id);

      this.emitToUsers(recipients, 'message:new', response);
      return;
    }

    throw new BadRequestException({
      message: 'Support session is closed',
      errorCode: 'SUPPORT_SESSION_CLOSED',
    });
  }

  private async handleEncryptedConversationMessage(params: {
    user: SocketUser;
    body: SocketSendMessageDto;
  }): Promise<void> {
    const message = await this.saveEncryptedMessageFromSocket(
      params.user.userId,
      params.body,
    );
    const response = MessageResponseDto.fromDomain(message);
    const participantUserIds =
      await this.conversationRepository.getParticipantUserIds(
        params.body.conversationId,
      );
    this.emitToUsers(participantUserIds, 'message:new', response);
    this.logger.log(
      `SOCKET_MESSAGE_SENT userId=${params.user.userId} conversationId=${params.body.conversationId} messageId=${response.messageId}`,
    );
  }

  private async saveEncryptedMessageFromSocket(
    senderUserId: string,
    body: SocketSendMessageDto,
  ) {
    if (
      !body.senderKeyId ||
      !body.ciphertext ||
      !body.nonceBase64 ||
      !body.senderSignatureBase64
    ) {
      throw new BadRequestException({
        message: 'Encrypted message fields are required',
        errorCode: 'ENCRYPTED_MESSAGE_FIELDS_REQUIRED',
      });
    }

    return this.sendMessageUseCase.execute(
      new SendMessageCommand(
        body.conversationId,
        senderUserId,
        body.senderKeyId,
        body.clientMessageId,
        body.ciphertext,
        body.nonceBase64,
        body.senderSignatureBase64,
        body.handoffReplayOfMessageId ?? null,
      ),
    );
  }

  @SubscribeMessage('typing:start')
  async typingStart(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() body: SocketTypingDto,
  ): Promise<void> {
    const user = this.requireSocketUser(client);
    await this.ensureParticipant(body.conversationId, user.userId);
    client.to(this.conversationRoom(body.conversationId)).emit('typing:start', {
      conversationId: body.conversationId,
      userId: user.userId,
    });
  }

  @SubscribeMessage('typing:stop')
  async typingStop(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() body: SocketTypingDto,
  ): Promise<void> {
    const user = this.requireSocketUser(client);
    await this.ensureParticipant(body.conversationId, user.userId);
    client.to(this.conversationRoom(body.conversationId)).emit('typing:stop', {
      conversationId: body.conversationId,
      userId: user.userId,
    });
  }

  @SubscribeMessage('call:offer')
  async callOffer(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() body: SocketCallDto,
  ): Promise<void> {
    const user = this.requireSocketUser(client);
    await this.ensureParticipant(body.conversationId, user.userId);
    this.server.to(this.userRoom(body.targetUserId)).emit('call:offer', {
      conversationId: body.conversationId,
      fromUserId: user.userId,
      offer: body.offer,
    });
  }

  @SubscribeMessage('call:answer')
  async callAnswer(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() body: SocketCallDto,
  ): Promise<void> {
    const user = this.requireSocketUser(client);
    await this.ensureParticipant(body.conversationId, user.userId);
    this.server.to(this.userRoom(body.targetUserId)).emit('call:answer', {
      conversationId: body.conversationId,
      fromUserId: user.userId,
      answer: body.answer,
    });
  }

  @SubscribeMessage('call:ice-candidate')
  async callIceCandidate(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() body: SocketCallDto,
  ): Promise<void> {
    const user = this.requireSocketUser(client);
    await this.ensureParticipant(body.conversationId, user.userId);
    this.server
      .to(this.userRoom(body.targetUserId))
      .emit('call:ice-candidate', {
        conversationId: body.conversationId,
        fromUserId: user.userId,
        candidate: body.candidate,
      });
  }

  @SubscribeMessage('call:end')
  async callEnd(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() body: SocketCallDto,
  ): Promise<void> {
    const user = this.requireSocketUser(client);
    await this.ensureParticipant(body.conversationId, user.userId);
    this.server.to(this.userRoom(body.targetUserId)).emit('call:end', {
      conversationId: body.conversationId,
      fromUserId: user.userId,
    });
  }

  private emitToUsers(
    userIds: string[],
    event: string,
    payload: unknown,
  ): void {
    for (const userId of [...new Set(userIds)]) {
      this.server.to(this.userRoom(userId)).emit(event, payload);
    }
  }

  private extractToken(client: Socket): string {
    const auth = (client.handshake.auth ?? {}) as Record<string, unknown>;
    const candidates: unknown[] = [
      auth.token,
      auth.accessToken,
      auth.authorization,
      client.handshake.query?.token,
      client.handshake.query?.accessToken,
      client.handshake.headers.authorization,
    ];

    for (const candidate of candidates) {
      const value: unknown = Array.isArray(candidate)
        ? (candidate as unknown[])[0]
        : candidate;
      if (typeof value !== 'string' || value.trim().length === 0) continue;
      const normalized = value.trim();
      return normalized.toLowerCase().startsWith('bearer ')
        ? normalized.slice('Bearer '.length).trim()
        : normalized;
    }

    return '';
  }

  private socketData(client: AuthenticatedSocket): AuthenticatedSocketData {
    return client.data as AuthenticatedSocketData;
  }

  private requireSocketUser(client: AuthenticatedSocket): SocketUser {
    const user = this.socketData(client).user;
    if (!user) throw new Error('Socket user missing');
    return user;
  }

  private async ensureParticipant(
    conversationId: string,
    userId: string,
  ): Promise<void> {
    const isParticipant = await this.conversationRepository.isParticipant(
      conversationId,
      userId,
    );
    if (!isParticipant)
      throw new Error('Socket user is not conversation participant');
  }

  private userRoom(userId: string): string {
    return `user:${userId}`;
  }
  private conversationRoom(conversationId: string): string {
    return `conversation:${conversationId}`;
  }

  private extractErrorMessage(error: unknown): string {
    if (error instanceof Error) {
      const maybeHttpException = error as Error & {
        getResponse?: () => unknown;
      };
      if (typeof maybeHttpException.getResponse === 'function') {
        const response = maybeHttpException.getResponse();
        if (typeof response === 'string') return response;
        if (
          typeof response === 'object' &&
          response !== null &&
          'message' in response
        ) {
          const message = (response as { message?: unknown }).message;
          if (Array.isArray(message)) return message.join(', ');
          if (typeof message === 'string') return message;
        }
      }
      return error.message;
    }
    return String(error);
  }
}

import {
  Inject,
  Logger,
} from '@nestjs/common';

import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';

import type {
  Server,
  Socket,
} from 'socket.io';

import { JwtUserResolver } from '../../auth/infrastructure/jwt-user.resolver';

import {
  CONVERSATION_REPOSITORY,
} from '../../conversations/domain/repositories/conversation.repository';

import type {
  ConversationRepository,
} from '../../conversations/domain/repositories/conversation.repository';

import { SendMessageCommand } from '../../messages/application/commands/send-message.command';
import { SendMessageUseCase } from '../../messages/application/use-cases/send-message.usecase';
import { MessageResponseDto } from '../../messages/api/dto/message-response.dto';

import type {
  SocketCallDto,
} from '../dto/socket-call.dto';

import type {
  SocketSendMessageDto,
} from '../dto/socket-send-message.dto';

import type {
  SocketTypingDto,
} from '../dto/socket-typing.dto';

type SocketUser = {
  userId: string;
  role?: string;
  email?: string;
};

type AuthenticatedSocket = Socket & {
  data: {
    user?: SocketUser;
  };
};

@WebSocketGateway({
  namespace: 'chat',
  cors: {
    origin: true,
    credentials: true,
  },
})
export class ChatGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  private readonly logger = new Logger(
    ChatGateway.name,
  );

  @WebSocketServer()
  private readonly server!: Server;

  constructor(
    private readonly jwtUserResolver:
      JwtUserResolver,

    private readonly sendMessageUseCase:
      SendMessageUseCase,

    @Inject(CONVERSATION_REPOSITORY)
    private readonly conversationRepository:
      ConversationRepository,
  ) {}

  async handleConnection(
    client: AuthenticatedSocket,
  ): Promise<void> {
    try {
      const token = this.extractToken(client);

      const user =
        await this.jwtUserResolver.resolve(token);

      client.data.user = user;

      await client.join(
        this.userRoom(user.userId),
      );

      this.logger.log(
        `SOCKET_CONNECTED socketId=${client.id} userId=${user.userId}`,
      );

      client.emit('connected', {
        success: true,
        userId: user.userId,
      });
    } catch {
      client.emit('unauthorized', {
        success: false,
        message: 'Socket authentication failed',
      });

      client.disconnect(true);
    }
  }

  handleDisconnect(
    client: AuthenticatedSocket,
  ): void {
    this.logger.log(
      `SOCKET_DISCONNECTED socketId=${client.id} userId=${client.data.user?.userId ?? 'UNKNOWN'}`,
    );
  }

  @SubscribeMessage('conversation:join')
  async joinConversation(
    @ConnectedSocket()
    client: AuthenticatedSocket,

    @MessageBody()
    body: { conversationId: string },
  ): Promise<void> {
    const user = this.requireSocketUser(client);

    await this.ensureParticipant(
      body.conversationId,
      user.userId,
    );

    await client.join(
      this.conversationRoom(body.conversationId),
    );

    client.emit('conversation:joined', {
      conversationId: body.conversationId,
    });
  }

  @SubscribeMessage('message:send')
  async sendMessage(
    @ConnectedSocket()
    client: AuthenticatedSocket,

    @MessageBody()
    body: SocketSendMessageDto,
  ): Promise<void> {
    const user = this.requireSocketUser(client);

    const message =
      await this.sendMessageUseCase.execute(
        new SendMessageCommand(
          body.conversationId,
          user.userId,
          body.senderKeyId,
          body.clientMessageId,
          body.ciphertext,
          body.nonceBase64,
          body.senderSignatureBase64,
        ),
      );

    const response =
      MessageResponseDto.fromDomain(message);

    const participantUserIds =
      await this.conversationRepository
        .getParticipantUserIds(
          body.conversationId,
        );

    for (const participantUserId of participantUserIds) {
      this.server
        .to(this.userRoom(participantUserId))
        .emit('message:new', response);
    }
  }

  @SubscribeMessage('typing:start')
  async typingStart(
    @ConnectedSocket()
    client: AuthenticatedSocket,

    @MessageBody()
    body: SocketTypingDto,
  ): Promise<void> {
    const user = this.requireSocketUser(client);

    await this.ensureParticipant(
      body.conversationId,
      user.userId,
    );

    client
      .to(this.conversationRoom(body.conversationId))
      .emit('typing:start', {
        conversationId: body.conversationId,
        userId: user.userId,
      });
  }

  @SubscribeMessage('typing:stop')
  async typingStop(
    @ConnectedSocket()
    client: AuthenticatedSocket,

    @MessageBody()
    body: SocketTypingDto,
  ): Promise<void> {
    const user = this.requireSocketUser(client);

    await this.ensureParticipant(
      body.conversationId,
      user.userId,
    );

    client
      .to(this.conversationRoom(body.conversationId))
      .emit('typing:stop', {
        conversationId: body.conversationId,
        userId: user.userId,
      });
  }

  @SubscribeMessage('call:offer')
  async callOffer(
    @ConnectedSocket()
    client: AuthenticatedSocket,

    @MessageBody()
    body: SocketCallDto,
  ): Promise<void> {
    const user = this.requireSocketUser(client);

    await this.ensureParticipant(
      body.conversationId,
      user.userId,
    );

    this.server
      .to(this.userRoom(body.targetUserId))
      .emit('call:offer', {
        conversationId: body.conversationId,
        fromUserId: user.userId,
        offer: body.offer,
      });
  }

  @SubscribeMessage('call:answer')
  async callAnswer(
    @ConnectedSocket()
    client: AuthenticatedSocket,

    @MessageBody()
    body: SocketCallDto,
  ): Promise<void> {
    const user = this.requireSocketUser(client);

    await this.ensureParticipant(
      body.conversationId,
      user.userId,
    );

    this.server
      .to(this.userRoom(body.targetUserId))
      .emit('call:answer', {
        conversationId: body.conversationId,
        fromUserId: user.userId,
        answer: body.answer,
      });
  }

  @SubscribeMessage('call:ice-candidate')
  async callIceCandidate(
    @ConnectedSocket()
    client: AuthenticatedSocket,

    @MessageBody()
    body: SocketCallDto,
  ): Promise<void> {
    const user = this.requireSocketUser(client);

    await this.ensureParticipant(
      body.conversationId,
      user.userId,
    );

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
    @ConnectedSocket()
    client: AuthenticatedSocket,

    @MessageBody()
    body: SocketCallDto,
  ): Promise<void> {
    const user = this.requireSocketUser(client);

    await this.ensureParticipant(
      body.conversationId,
      user.userId,
    );

    this.server
      .to(this.userRoom(body.targetUserId))
      .emit('call:end', {
        conversationId: body.conversationId,
        fromUserId: user.userId,
      });
  }

  private extractToken(
    client: Socket,
  ): string {
    const authToken =
      client.handshake.auth?.token;

    if (typeof authToken === 'string') {
      return authToken;
    }

    const authorization =
      client.handshake.headers.authorization;

    if (authorization?.startsWith('Bearer ')) {
      return authorization.slice(
        'Bearer '.length,
      );
    }

    return '';
  }

  private requireSocketUser(
    client: AuthenticatedSocket,
  ): SocketUser {
    const user = client.data.user;

    if (!user) {
      throw new Error('Socket user missing');
    }

    return user;
  }

  private async ensureParticipant(
    conversationId: string,
    userId: string,
  ): Promise<void> {
    const isParticipant =
      await this.conversationRepository.isParticipant(
        conversationId,
        userId,
      );

    if (!isParticipant) {
      throw new Error(
        'Socket user is not conversation participant',
      );
    }
  }

  private userRoom(
    userId: string,
  ): string {
    return `user:${userId}`;
  }

  private conversationRoom(
    conversationId: string,
  ): string {
    return `conversation:${conversationId}`;
  }
}
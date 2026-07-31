import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('Realtime')
@Controller({ path: 'realtime', version: '1' })
export class RealtimeConfigController {
  @Get('config')
  @ApiOperation({
    summary: 'Return the Socket.IO namespace, path and required events',
  })
  getConfig() {
    return {
      success: true,
      data: {
        namespace: '/chat',
        path: '/api/chat/socket.io',
        transport: 'websocket',
        authentication: {
          preferred: 'handshake.auth.token',
          accepted: [
            'handshake.auth.token',
            'handshake.auth.accessToken',
            'Authorization: Bearer <JWT>',
            'query.token',
          ],
        },
        events: {
          connect: 'connected',
          joinConversation: 'conversation:join',
          joinedConversation: 'conversation:joined',
          sendMessage: 'message:send',
          receiveMessage: 'message:new',
        },
      },
    };
  }
}

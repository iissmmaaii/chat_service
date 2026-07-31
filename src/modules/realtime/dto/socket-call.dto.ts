export interface SocketCallDto {
  conversationId: string;
  targetUserId: string;
  offer?: unknown;
  answer?: unknown;
  candidate?: unknown;
}

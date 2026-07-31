import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export type AiChatAnswerResponse = {
  answer: string;
  confidence: number;
  shouldHandoffToAdmin: boolean;
  handoffReason: string | null;
  adminSummary?: string | null;
  sources: Array<{
    documentId: string;
    chunkId: string;
    score: number;
    title?: string | null;
  }>;
};

@Injectable()
export class AiChatClientService {
  private readonly logger = new Logger(AiChatClientService.name);

  constructor(private readonly configService: ConfigService) {}

  async answer(params: {
    conversationId: string;
    userId: string;
    message: string;
    language?: string;
  }): Promise<AiChatAnswerResponse> {
    const baseUrl =
      this.configService.get<string>('AI_SERVICE_BASE_URL') ??
      'http://127.0.0.1:8000';
    const url = `${baseUrl.replace(/\/$/, '')}/api/v1/chat/answer`;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        conversationId: params.conversationId,
        userId: params.userId,
        message: params.message,
        language: params.language ?? 'ar',
      }),
    });

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      this.logger.error(
        `AI service failed status=${response.status} body=${body}`,
      );
      throw new Error(`AI_SERVICE_FAILED_${response.status}`);
    }

    return (await response.json()) as AiChatAnswerResponse;
  }
}

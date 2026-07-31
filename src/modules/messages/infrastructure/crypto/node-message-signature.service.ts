import { Injectable } from '@nestjs/common';
import { createHash, verify as cryptoVerify } from 'crypto';

import { MessageSignatureService } from '../../domain/services/message-signature.service';

@Injectable()
export class NodeMessageSignatureService implements MessageSignatureService {
  sha256Base64(value: string): string {
    return createHash('sha256').update(value, 'utf8').digest('base64');
  }

  buildMessagePayload(params: {
    clientMessageId: string;
    conversationId: string;
    senderUserId: string;
    senderKeyId: string;
    ciphertextSha256: string;
    nonceBase64: string;
  }): string {
    return [
      'CHAT_MESSAGE',
      'v1',
      params.clientMessageId,
      params.conversationId,
      params.senderUserId,
      params.senderKeyId,
      params.ciphertextSha256,
      params.nonceBase64,
    ].join('|');
  }

  verify(params: {
    publicKeyPem: string;
    payload: string;
    signatureBase64: string;
  }): boolean {
    return cryptoVerify(
      null,
      Buffer.from(params.payload, 'utf8'),
      params.publicKeyPem,
      Buffer.from(params.signatureBase64, 'base64'),
    );
  }
}

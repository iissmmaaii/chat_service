import { ApiProperty } from '@nestjs/swagger';

export class ErrorResponseDto {
  @ApiProperty({ example: false })
  success!: boolean;

  @ApiProperty({ example: 'Public key not found' })
  message!: string;

  @ApiProperty({ example: 'PUBLIC_KEY_NOT_FOUND' })
  errorCode!: string;

  @ApiProperty({ example: 404 })
  statusCode!: number;

  @ApiProperty({ example: '2026-06-10T12:00:00.000Z' })
  timestamp!: string;

  @ApiProperty({ example: '/api/chat/v1/conversations' })
  path!: string;

  @ApiProperty({ example: '3c7cb474-16a3-4cb9-9c4c-123456789abc' })
  correlationId!: string;

  @ApiProperty({ required: false })
  details?: unknown;
}

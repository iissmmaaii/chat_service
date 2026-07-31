import { ApiProperty } from '@nestjs/swagger';

export class ApiResponseDto<T> {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiProperty({ example: 'Request completed successfully' })
  message!: string;

  data!: T | null;

  @ApiProperty({ example: '2026-06-10T12:00:00.000Z' })
  timestamp!: string;

  @ApiProperty({ example: '/api/chat/v1/conversations' })
  path!: string;

  @ApiProperty({ example: '3c7cb474-16a3-4cb9-9c4c-123456789abc' })
  correlationId!: string;

  static success<T>(
    data: T,
    message: string,
    path: string,
    correlationId: string,
  ): ApiResponseDto<T> {
    return {
      success: true,
      message,
      data,
      timestamp: new Date().toISOString(),
      path,
      correlationId,
    };
  }
}

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Length,
} from 'class-validator';

export class SendMessageRequestDto {
  @ApiProperty({ example: 'client-msg-001' })
  @IsString()
  @IsNotEmpty()
  @Length(1, 100)
  clientMessageId!: string;

  @ApiPropertyOptional({
    enum: ['ENCRYPTED', 'CLEAR_TEXT'],
    default: 'ENCRYPTED',
  })
  @IsOptional()
  @IsIn(['ENCRYPTED', 'CLEAR_TEXT'])
  messageMode?: 'ENCRYPTED' | 'CLEAR_TEXT';

  @ApiPropertyOptional({ example: 'c5c8f13b-9f90-4be7-9377-4e5f64010a12' })
  @IsOptional()
  @IsUUID()
  senderKeyId?: string;

  @ApiPropertyOptional({ example: 'encrypted-message-base64-or-json' })
  @IsOptional()
  @IsString()
  ciphertext?: string;

  @ApiPropertyOptional({ example: 'nonceBase64Value' })
  @IsOptional()
  @IsString()
  nonceBase64?: string;

  @ApiPropertyOptional({ example: 'signatureBase64Value' })
  @IsOptional()
  @IsString()
  senderSignatureBase64?: string;

  @ApiPropertyOptional({ example: 'كيف أفتح حساب؟' })
  @IsOptional()
  @IsString()
  clearText?: string;

  @ApiPropertyOptional({ example: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee' })
  @IsOptional()
  @IsUUID()
  handoffReplayOfMessageId?: string;
}

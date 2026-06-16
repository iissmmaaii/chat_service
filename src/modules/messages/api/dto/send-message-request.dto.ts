import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsUUID, Length } from 'class-validator';

export class SendMessageRequestDto {
  @ApiProperty({ example: 'client-msg-001' })
  @IsString()
  @IsNotEmpty()
  @Length(1, 100)
  clientMessageId!: string;

  @ApiProperty({ example: 'c5c8f13b-9f90-4be7-9377-4e5f64010a12' })
  @IsUUID()
  senderKeyId!: string;

  @ApiProperty({ example: 'encrypted-message-base64-or-json' })
  @IsString()
  @IsNotEmpty()
  ciphertext!: string;

  @ApiProperty({ example: 'nonceBase64Value' })
  @IsString()
  @IsNotEmpty()
  nonceBase64!: string;

  @ApiProperty({ example: 'signatureBase64Value' })
  @IsString()
  @IsNotEmpty()
  senderSignatureBase64!: string;
}
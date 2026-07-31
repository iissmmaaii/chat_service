import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class CreatePrivateConversationRequestDto {
  @ApiProperty({ example: '2d44b381-6f65-4ea1-8b64-6c1f35c95ec0' })
  @IsUUID()
  otherUserId!: string;
}

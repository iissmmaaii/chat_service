import { ApiProperty } from '@nestjs/swagger';

import { UserPublicKey } from '../../domain/entities/user-public-key.entity';

export class PublicKeyResponseDto {
  @ApiProperty({ example: '2d44b381-6f65-4ea1-8b64-6c1f35c95ec0' })
  userId!: string;

  @ApiProperty({ example: 'c5c8f13b-9f90-4be7-9377-4e5f64010a12' })
  keyId!: string;

  @ApiProperty({ example: 'ACTIVE' })
  status!: string;

  @ApiProperty({ example: 'f6d2a7b3...' })
  publicKeyHash!: string;

  @ApiProperty({
    example: '-----BEGIN PUBLIC KEY-----\\n...\\n-----END PUBLIC KEY-----',
  })
  publicKeyPem!: string;

  static fromDomain(domain: UserPublicKey): PublicKeyResponseDto {
    return {
      userId: domain.getUserId(),
      keyId: domain.getKeyId(),
      status: domain.getStatus(),
      publicKeyHash: domain.getPublicKeyHash(),
      publicKeyPem: domain.getPublicKeyPem(),
    };
  }
}

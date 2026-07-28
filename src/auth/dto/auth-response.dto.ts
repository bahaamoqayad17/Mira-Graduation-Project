import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class BusinessInfoDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  email: string;

  @ApiProperty()
  logoUrl?: string;

  @ApiProperty()
  status: string;

  @ApiProperty()
  business_type: string;

  @ApiProperty()
  memberId: string;

  @ApiProperty({ enum: ['owner', 'provider'] })
  effectiveRole: 'owner' | 'provider';

  @ApiProperty({ enum: ['owner', 'provider'], type: [String] })
  availableRoles: Array<'owner' | 'provider'>;

  @ApiProperty({ enum: ['owner', 'provider'] })
  rawMemberRole: string;

  @ApiProperty({ type: [String] })
  permissions: string[];

  @ApiProperty()
  isBookableProvider: boolean;

  @ApiPropertyOptional()
  providerDisplayName?: string | null;

  @ApiPropertyOptional()
  timezone?: string;

  @ApiPropertyOptional()
  currency?: string;
}

class AuthAccessDto {
  @ApiProperty({ enum: ['admin', 'user'] })
  platformRole: 'admin' | 'user';

  @ApiProperty()
  isSuperAdmin: boolean;

  @ApiProperty({ enum: ['admin', 'owner', 'provider'], type: [String] })
  availableRoles: Array<'admin' | 'owner' | 'provider'>;

  @ApiPropertyOptional({ enum: ['admin', 'owner', 'provider'] })
  defaultRole?: 'admin' | 'owner' | 'provider' | null;

  @ApiPropertyOptional()
  defaultRoute?: string | null;

  @ApiProperty({ type: [BusinessInfoDto] })
  memberships: BusinessInfoDto[];

  @ApiProperty({ type: [BusinessInfoDto] })
  ownerBusinesses: BusinessInfoDto[];

  @ApiProperty({ type: [BusinessInfoDto] })
  providerBusinesses: BusinessInfoDto[];
}

export class AuthResponseDto {
  @ApiProperty()
  access_token: string;

  @ApiProperty()
  user: {
    id: string;
    name: string;
    email: string;
    mobile_number: string;
    role: string;
  };

  @ApiProperty({ type: AuthAccessDto })
  access: AuthAccessDto;

  @ApiPropertyOptional({
    description: 'Legacy single-business shortcut kept for compatibility',
  })
  business?: string;

  @ApiPropertyOptional({
    type: [BusinessInfoDto],
    description: 'Legacy memberships list kept for compatibility',
  })
  businesses?: BusinessInfoDto[];
}

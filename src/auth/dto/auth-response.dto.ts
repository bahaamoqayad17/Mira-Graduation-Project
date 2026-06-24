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

  @ApiProperty({ enum: ['admin', 'owner', 'manager', 'staff'] })
  memberRole: string;

  @ApiProperty({ type: [String] })
  permissions: string[];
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

  @ApiPropertyOptional({
    type: [BusinessInfoDto],
    description: 'List of businesses the user belongs to (if any)',
  })
  businesses?: BusinessInfoDto[];
}

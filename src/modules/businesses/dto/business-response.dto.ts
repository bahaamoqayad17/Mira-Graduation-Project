import { ApiProperty } from '@nestjs/swagger';

export class BusinessResponseDto {
  @ApiProperty()
  _id: string;

  @ApiProperty()
  owner: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  email: string;

  @ApiProperty()
  mobile_number: string;

  @ApiProperty({ required: false })
  description?: string;

  @ApiProperty({ required: false })
  logoUrl?: string;

  @ApiProperty({ required: false })
  address?: {
    street?: string;
    city?: string;
    state?: string;
    zip?: string;
    country?: string;
  };

  @ApiProperty()
  timezone: string;

  @ApiProperty()
  currency: string;

  @ApiProperty()
  status: string;

  @ApiProperty({ required: false })
  website?: string;

  @ApiProperty({ type: [String], required: false })
  social_media_urls?: string[];

  @ApiProperty({ required: false })
  activePlan?: string;

  @ApiProperty({ required: false })
  activeSubscription?: string;

  @ApiProperty({ required: false })
  twilio?: {
    sid?: string;
    mobileNumber?: string;
    messagingServiceSid?: string;
    provisionStatus?: 'pending' | 'provisioning' | 'ready' | 'failed';
    provisionError?: string;
  };

  @ApiProperty({ required: false })
  miraStatus?: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

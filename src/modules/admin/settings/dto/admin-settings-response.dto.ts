import { ApiProperty } from '@nestjs/swagger';

export class AdminSettingsMaintenanceBannerDto {
  @ApiProperty()
  enabled: boolean;

  @ApiProperty({ required: false, nullable: true })
  message?: string | null;
}

export class AdminSettingsResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  defaultLocale: string;

  @ApiProperty()
  defaultCurrency: string;

  @ApiProperty({ required: false, nullable: true })
  supportEmail?: string | null;

  @ApiProperty({ type: AdminSettingsMaintenanceBannerDto })
  maintenanceBanner: AdminSettingsMaintenanceBannerDto;

  @ApiProperty()
  defaultAiModel: string;

  @ApiProperty()
  defaultMiraStatusForNewBusinesses: string;

  @ApiProperty()
  trialLengthDays: number;

  @ApiProperty()
  signupEnabled: boolean;

  @ApiProperty({ type: [String] })
  adminNotificationEmails: string[];

  @ApiProperty()
  createdAt: string;

  @ApiProperty()
  updatedAt: string;
}

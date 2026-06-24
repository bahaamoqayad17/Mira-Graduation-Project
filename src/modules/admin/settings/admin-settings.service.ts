import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  AUDIT_ACTIONS,
  AUDIT_RESOURCES,
  AUDIT_SOURCES,
} from '../../../shared/constants/audit.constants';
import { AuditLogsService } from '../../../shared/services/audit-logs.service';
import { AdminSettingsResponseDto, UpdateAdminSettingsDto } from './dto';
import {
  PlatformSettings,
  PlatformSettingsDocument,
} from './schemas/platform-settings.schema';

const PLATFORM_SETTINGS_KEY = 'platform';

@Injectable()
export class AdminSettingsService {
  constructor(
    @InjectModel(PlatformSettings.name)
    private readonly platformSettingsModel: Model<PlatformSettingsDocument>,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async getSettings(): Promise<AdminSettingsResponseDto> {
    const settings = await this.ensureSettings();
    return this.mapSettings(settings);
  }

  async updateSettings(
    dto: UpdateAdminSettingsDto,
    actorUserId?: string,
  ): Promise<AdminSettingsResponseDto> {
    const settings = await this.ensureSettings();
    const before = this.toAuditSnapshot(settings);

    if (dto.defaultLocale !== undefined) {
      settings.defaultLocale = dto.defaultLocale.trim();
    }
    if (dto.defaultCurrency !== undefined) {
      settings.defaultCurrency = dto.defaultCurrency.trim().toUpperCase();
    }
    if (dto.supportEmail !== undefined) {
      settings.supportEmail = dto.supportEmail.trim().toLowerCase();
    }
    if (dto.maintenanceBanner !== undefined) {
      settings.maintenanceBanner = {
        enabled: dto.maintenanceBanner.enabled ?? false,
        message: dto.maintenanceBanner.message?.trim() || undefined,
      };
    }
    if (dto.defaultAiModel !== undefined) {
      settings.defaultAiModel = dto.defaultAiModel.trim();
    }
    if (dto.defaultMiraStatusForNewBusinesses !== undefined) {
      settings.defaultMiraStatusForNewBusinesses =
        dto.defaultMiraStatusForNewBusinesses;
    }
    if (dto.trialLengthDays !== undefined) {
      settings.trialLengthDays = dto.trialLengthDays;
    }
    if (dto.signupEnabled !== undefined) {
      settings.signupEnabled = dto.signupEnabled;
    }
    if (dto.adminNotificationEmails !== undefined) {
      settings.adminNotificationEmails = dto.adminNotificationEmails.map((email) =>
        email.trim().toLowerCase(),
      );
    }

    await settings.save();

    this.auditLogsService.log({
      user: actorUserId,
      actorType: actorUserId ? 'user' : 'system',
      action: AUDIT_ACTIONS.platformSettingsUpdated,
      resource: AUDIT_RESOURCES.platformSettings,
      resourceId: settings._id,
      before,
      after: this.toAuditSnapshot(settings),
      source: AUDIT_SOURCES.api,
      metadata: {
        scope: 'platform',
      },
    });

    return this.mapSettings(settings);
  }

  private async ensureSettings(): Promise<PlatformSettingsDocument> {
    const existing = await this.platformSettingsModel
      .findOne({ key: PLATFORM_SETTINGS_KEY })
      .exec();

    if (existing) {
      return existing;
    }

    return this.platformSettingsModel.create({
      key: PLATFORM_SETTINGS_KEY,
    });
  }

  private mapSettings(settings: PlatformSettingsDocument): AdminSettingsResponseDto {
    return {
      id: String(settings._id),
      defaultLocale: settings.defaultLocale,
      defaultCurrency: settings.defaultCurrency,
      supportEmail: settings.supportEmail ?? null,
      maintenanceBanner: {
        enabled: Boolean(settings.maintenanceBanner?.enabled),
        message: settings.maintenanceBanner?.message ?? null,
      },
      defaultAiModel: settings.defaultAiModel,
      defaultMiraStatusForNewBusinesses:
        settings.defaultMiraStatusForNewBusinesses,
      trialLengthDays: Number(settings.trialLengthDays ?? 0),
      signupEnabled: Boolean(settings.signupEnabled),
      adminNotificationEmails: settings.adminNotificationEmails ?? [],
      createdAt: this.toIso(settings.createdAt),
      updatedAt: this.toIso(settings.updatedAt),
    };
  }

  private toAuditSnapshot(settings: PlatformSettingsDocument) {
    return {
      defaultLocale: settings.defaultLocale,
      defaultCurrency: settings.defaultCurrency,
      supportEmail: settings.supportEmail ?? null,
      maintenanceBanner: {
        enabled: Boolean(settings.maintenanceBanner?.enabled),
        message: settings.maintenanceBanner?.message ?? null,
      },
      defaultAiModel: settings.defaultAiModel,
      defaultMiraStatusForNewBusinesses:
        settings.defaultMiraStatusForNewBusinesses,
      trialLengthDays: Number(settings.trialLengthDays ?? 0),
      signupEnabled: Boolean(settings.signupEnabled),
      adminNotificationEmails: settings.adminNotificationEmails ?? [],
    };
  }

  private toIso(value?: Date | string | null): string {
    return value ? new Date(value).toISOString() : new Date(0).toISOString();
  }
}

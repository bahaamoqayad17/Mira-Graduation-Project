import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../../../auth/auth.module';
import { SharedModule } from '../../../shared/shared.module';
import { AdminRoleGuard } from '../common/guards/admin-role.guard';
import { AdminSettingsController } from './admin-settings.controller';
import { AdminSettingsService } from './admin-settings.service';
import {
  PlatformSettings,
  PlatformSettingsSchema,
} from './schemas/platform-settings.schema';

@Module({
  imports: [
    AuthModule,
    SharedModule,
    MongooseModule.forFeature([
      { name: PlatformSettings.name, schema: PlatformSettingsSchema },
    ]),
  ],
  controllers: [AdminSettingsController],
  providers: [AdminSettingsService, AdminRoleGuard],
  exports: [AdminSettingsService],
})
export class AdminSettingsModule {}

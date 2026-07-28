import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../../../auth/auth.module';
import {
  AuditLog,
  AuditLogSchema,
} from '../../../shared/schemas/audit-log.schema';
import {
  Business,
  BusinessSchema,
} from '../../businesses/schemas/business.schema';
import { User, UserSchema } from '../../users/schemas/user.schema';
import { AdminRoleGuard } from '../common/guards/admin-role.guard';
import { AdminAuditLogsController } from './admin-audit-logs.controller';
import { AdminAuditLogsService } from './admin-audit-logs.service';

@Module({
  imports: [
    AuthModule,
    MongooseModule.forFeature([
      { name: AuditLog.name, schema: AuditLogSchema },
      { name: Business.name, schema: BusinessSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  controllers: [AdminAuditLogsController],
  providers: [AdminAuditLogsService, AdminRoleGuard],
  exports: [AdminAuditLogsService],
})
export class AdminAuditLogsModule {}

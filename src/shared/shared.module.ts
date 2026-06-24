import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuditLog, AuditLogSchema } from './schemas/audit-log.schema';
import { Contact, ContactSchema } from './schemas/contact.schema';
import { RequestContextService } from './context/request-context.service';
import { AuditBackgroundQueueService } from './services/audit-background-queue.service';
import { AuditLogsService } from './services/audit-logs.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: AuditLog.name, schema: AuditLogSchema },
      { name: Contact.name, schema: ContactSchema },
    ]),
  ],
  providers: [
    RequestContextService,
    AuditBackgroundQueueService,
    AuditLogsService,
  ],
  exports: [MongooseModule, RequestContextService, AuditLogsService],
})
export class SharedModule {}

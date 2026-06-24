import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { AdminRoleGuard } from '../common/guards/admin-role.guard';
import { AdminAuditLogsService } from './admin-audit-logs.service';
import {
  AdminAuditLogDetailResponseDto,
  AdminAuditLogsQueryDto,
  AdminAuditLogsResponseDto,
} from './dto';

@ApiTags('Admin Audit Logs')
@Controller('admin/audit-logs')
@UseGuards(JwtAuthGuard, AdminRoleGuard)
@ApiBearerAuth()
export class AdminAuditLogsController {
  constructor(
    private readonly adminAuditLogsService: AdminAuditLogsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List platform audit logs' })
  @ApiResponse({ status: 200, type: AdminAuditLogsResponseDto })
  findAll(
    @Query() query: AdminAuditLogsQueryDto,
  ): Promise<AdminAuditLogsResponseDto> {
    return this.adminAuditLogsService.findAll(query);
  }

  @Get(':auditLogId')
  @ApiOperation({ summary: 'Get audit log detail' })
  @ApiResponse({ status: 200, type: AdminAuditLogDetailResponseDto })
  @ApiNotFoundResponse({ description: 'Audit log not found' })
  findOne(
    @Param('auditLogId') auditLogId: string,
  ): Promise<AdminAuditLogDetailResponseDto> {
    return this.adminAuditLogsService.findOne(auditLogId);
  }
}

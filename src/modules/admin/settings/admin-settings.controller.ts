import { Body, Controller, Get, Patch, Req, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { AdminRoleGuard } from '../common/guards/admin-role.guard';
import { AdminSettingsService } from './admin-settings.service';
import { AdminSettingsResponseDto, UpdateAdminSettingsDto } from './dto';

@ApiTags('Admin Settings')
@Controller('admin/settings')
@UseGuards(JwtAuthGuard, AdminRoleGuard)
@ApiBearerAuth()
export class AdminSettingsController {
  constructor(private readonly adminSettingsService: AdminSettingsService) {}

  @Get()
  @ApiOperation({ summary: 'Get platform settings' })
  @ApiResponse({ status: 200, type: AdminSettingsResponseDto })
  getSettings(): Promise<AdminSettingsResponseDto> {
    return this.adminSettingsService.getSettings();
  }

  @Patch()
  @ApiOperation({ summary: 'Update platform settings' })
  @ApiResponse({ status: 200, type: AdminSettingsResponseDto })
  updateSettings(
    @Body() body: UpdateAdminSettingsDto,
    @Req() req: any,
  ): Promise<AdminSettingsResponseDto> {
    return this.adminSettingsService.updateSettings(body, req?.user?._id);
  }
}

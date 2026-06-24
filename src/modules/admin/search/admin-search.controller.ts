import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { AdminRoleGuard } from '../common/guards/admin-role.guard';
import { AdminSearchService } from './admin-search.service';
import { AdminSearchQueryDto, AdminSearchResponseDto } from './dto';

@ApiTags('Admin Search')
@Controller('admin/search')
@UseGuards(JwtAuthGuard, AdminRoleGuard)
@ApiBearerAuth()
export class AdminSearchController {
  constructor(private readonly adminSearchService: AdminSearchService) {}

  @Get()
  @ApiOperation({ summary: 'Search across platform admin entities' })
  @ApiResponse({ status: 200, type: AdminSearchResponseDto })
  search(
    @Query() query: AdminSearchQueryDto,
  ): Promise<AdminSearchResponseDto> {
    return this.adminSearchService.search(query);
  }
}

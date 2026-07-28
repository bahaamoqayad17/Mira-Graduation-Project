import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { AdminRoleGuard } from '../common/guards/admin-role.guard';
import { AdminMiraCentralService } from './admin-mira-central.service';
import {
  AdminMiraCentralAnalyticsResponseDto,
  AdminMiraCentralConversationDetailResponseDto,
  AdminMiraCentralConversationsResponseDto,
  AdminMiraCentralHandoffDetailResponseDto,
  AdminMiraCentralHandoffsQueryDto,
  AdminMiraCentralHandoffsResponseDto,
  AdminMiraCentralLeadsQueryDto,
  AdminMiraCentralLeadsResponseDto,
  AdminMiraCentralMetricsQueryDto,
  AdminMiraCentralQueryDto,
  AdminMiraCentralSendMessageDto,
  AdminMiraCentralSummaryResponseDto,
  AdminMiraCentralSupportIntakesQueryDto,
  AdminMiraCentralSupportIntakesResponseDto,
  AdminMiraCentralTestMessageDto,
  AdminMiraCentralTestMessageResponseDto,
  AdminMiraCentralUpdateFlowDto,
  AdminMiraCentralUpdateStatusDto,
} from './dto';

@ApiTags('Admin Mira Central')
@Controller('admin/mira-central')
@UseGuards(JwtAuthGuard, AdminRoleGuard)
@ApiBearerAuth()
export class AdminMiraCentralController {
  constructor(
    private readonly adminMiraCentralService: AdminMiraCentralService,
  ) {}

  @Post('test-message')
  @ApiOperation({ summary: 'Send a test message through the Mira Central runtime' })
  @ApiResponse({ status: 201, type: AdminMiraCentralTestMessageResponseDto })
  testMessage(
    @Body() body: AdminMiraCentralTestMessageDto,
  ): Promise<AdminMiraCentralTestMessageResponseDto> {
    return this.adminMiraCentralService.testMessage(body);
  }

  @Get('conversations')
  @ApiOperation({ summary: 'List Mira Central conversations for admin review' })
  @ApiResponse({ status: 200, type: AdminMiraCentralConversationsResponseDto })
  findAll(
    @Query() query: AdminMiraCentralQueryDto,
  ): Promise<AdminMiraCentralConversationsResponseDto> {
    return this.adminMiraCentralService.findAll(query);
  }

  @Get('conversations/:id')
  @ApiOperation({ summary: 'Get Mira Central conversation detail' })
  @ApiResponse({
    status: 200,
    type: AdminMiraCentralConversationDetailResponseDto,
  })
  findOne(
    @Param('id') id: string,
  ): Promise<AdminMiraCentralConversationDetailResponseDto> {
    return this.adminMiraCentralService.findOne(id);
  }

  @Post('conversations/:id/messages')
  @ApiOperation({ summary: 'Send an admin message into an existing Mira Central conversation' })
  @ApiResponse({ status: 201, type: AdminMiraCentralTestMessageResponseDto })
  sendMessage(
    @Param('id') id: string,
    @Body() body: AdminMiraCentralSendMessageDto,
  ): Promise<AdminMiraCentralTestMessageResponseDto> {
    return this.adminMiraCentralService.sendMessage(id, body);
  }

  @Patch('conversations/:id/status')
  @ApiOperation({ summary: 'Update Mira Central conversation status' })
  @ApiResponse({
    status: 200,
    type: AdminMiraCentralConversationDetailResponseDto,
  })
  updateStatus(
    @Param('id') id: string,
    @Body() body: AdminMiraCentralUpdateStatusDto,
  ): Promise<AdminMiraCentralConversationDetailResponseDto> {
    return this.adminMiraCentralService.updateStatus(id, body);
  }

  @Patch('conversations/:id/flow')
  @ApiOperation({ summary: 'Override Mira Central conversation flow' })
  @ApiResponse({
    status: 200,
    type: AdminMiraCentralConversationDetailResponseDto,
  })
  updateFlow(
    @Param('id') id: string,
    @Body() body: AdminMiraCentralUpdateFlowDto,
  ): Promise<AdminMiraCentralConversationDetailResponseDto> {
    return this.adminMiraCentralService.updateFlow(id, body);
  }

  @Get('summary')
  @ApiOperation({ summary: 'Get Mira Central operational summary' })
  @ApiResponse({ status: 200, type: AdminMiraCentralSummaryResponseDto })
  getSummary(
    @Query() query: AdminMiraCentralMetricsQueryDto,
  ): Promise<AdminMiraCentralSummaryResponseDto> {
    return this.adminMiraCentralService.getSummary(query);
  }

  @Get('analytics')
  @ApiOperation({ summary: 'Get Mira Central analytics' })
  @ApiResponse({ status: 200, type: AdminMiraCentralAnalyticsResponseDto })
  getAnalytics(
    @Query() query: AdminMiraCentralMetricsQueryDto,
  ): Promise<AdminMiraCentralAnalyticsResponseDto> {
    return this.adminMiraCentralService.getAnalytics(query);
  }

  @Get('leads')
  @ApiOperation({ summary: 'List Mira Central captured leads' })
  @ApiResponse({ status: 200, type: AdminMiraCentralLeadsResponseDto })
  findLeads(
    @Query() query: AdminMiraCentralLeadsQueryDto,
  ): Promise<AdminMiraCentralLeadsResponseDto> {
    return this.adminMiraCentralService.findLeads(query);
  }

  @Get('support-intakes')
  @ApiOperation({ summary: 'List Mira Central support and provider-help intakes' })
  @ApiResponse({ status: 200, type: AdminMiraCentralSupportIntakesResponseDto })
  findSupportIntakes(
    @Query() query: AdminMiraCentralSupportIntakesQueryDto,
  ): Promise<AdminMiraCentralSupportIntakesResponseDto> {
    return this.adminMiraCentralService.findSupportIntakes(query);
  }

  @Get('handoffs')
  @ApiOperation({ summary: 'List Mira Central handoff records' })
  @ApiResponse({ status: 200, type: AdminMiraCentralHandoffsResponseDto })
  findHandoffs(
    @Query() query: AdminMiraCentralHandoffsQueryDto,
  ): Promise<AdminMiraCentralHandoffsResponseDto> {
    return this.adminMiraCentralService.findHandoffs(query);
  }

  @Get('handoffs/:id')
  @ApiOperation({ summary: 'Get Mira Central handoff detail' })
  @ApiResponse({ status: 200, type: AdminMiraCentralHandoffDetailResponseDto })
  findHandoffOne(
    @Param('id') id: string,
  ): Promise<AdminMiraCentralHandoffDetailResponseDto> {
    return this.adminMiraCentralService.findHandoffOne(id);
  }
}

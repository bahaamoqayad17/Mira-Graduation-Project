import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { AdminRoleGuard } from '../common/guards/admin-role.guard';
import { AdminConversationsService } from './admin-conversations.service';
import {
  AdminConversationDetailResponseDto,
  AdminConversationNoteDto,
  AdminConversationReviewStatusDto,
  AdminConversationsListResponseDto,
  AdminConversationsQueryDto,
  AdminConversationSupportTicketDto,
} from './dto';

@ApiTags('Admin Conversations')
@Controller('admin/conversations')
@UseGuards(JwtAuthGuard, AdminRoleGuard)
@ApiBearerAuth()
export class AdminConversationsController {
  constructor(
    private readonly adminConversationsService: AdminConversationsService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'List conversations for admin debugging and review',
  })
  @ApiResponse({ status: 200, type: AdminConversationsListResponseDto })
  findAll(
    @Query() query: AdminConversationsQueryDto,
  ): Promise<AdminConversationsListResponseDto> {
    return this.adminConversationsService.findAll(query);
  }

  @Get(':conversationId')
  @ApiOperation({
    summary: 'Get admin conversation detail with thread, AI usage, and related records',
  })
  @ApiResponse({ status: 200, type: AdminConversationDetailResponseDto })
  @ApiNotFoundResponse({ description: 'Conversation not found' })
  findOne(
    @Param('conversationId') conversationId: string,
  ): Promise<AdminConversationDetailResponseDto> {
    return this.adminConversationsService.findOne(conversationId);
  }

  @Patch(':conversationId/review-status')
  @ApiOperation({
    summary: 'Update admin review status for a conversation',
  })
  @ApiResponse({ status: 200, type: AdminConversationDetailResponseDto })
  updateReviewStatus(
    @Param('conversationId') conversationId: string,
    @Body() body: AdminConversationReviewStatusDto,
    @Req() req: any,
  ): Promise<AdminConversationDetailResponseDto> {
    return this.adminConversationsService.updateReviewStatus(
      conversationId,
      body.status,
      req?.user?._id,
    );
  }

  @Post(':conversationId/notes')
  @ApiOperation({
    summary: 'Append an internal admin note to a conversation',
  })
  @ApiResponse({ status: 201, type: AdminConversationDetailResponseDto })
  addNote(
    @Param('conversationId') conversationId: string,
    @Body() body: AdminConversationNoteDto,
    @Req() req: any,
  ): Promise<AdminConversationDetailResponseDto> {
    return this.adminConversationsService.addNote(
      conversationId,
      body.note,
      req?.user?._id,
    );
  }

  @Post(':conversationId/support-ticket')
  @ApiOperation({
    summary: 'Create a support ticket from a conversation',
  })
  @ApiResponse({ status: 201, type: AdminConversationDetailResponseDto })
  createSupportTicket(
    @Param('conversationId') conversationId: string,
    @Body() body: AdminConversationSupportTicketDto,
    @Req() req: any,
  ): Promise<AdminConversationDetailResponseDto> {
    return this.adminConversationsService.createSupportTicketFromConversation(
      conversationId,
      body,
      req?.user?._id,
    );
  }
}

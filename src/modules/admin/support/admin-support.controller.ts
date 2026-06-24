import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiNotFoundResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { FilesInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { AdminRoleGuard } from '../common/guards/admin-role.guard';
import { AdminSupportService } from './admin-support.service';
import {
  AdminSupportNoteDto,
  AdminSupportQueryDto,
  AdminSupportReplyDto,
  AdminSupportSummaryResponseDto,
  AdminSupportTicketDetailResponseDto,
  AdminSupportTicketsResponseDto,
  AdminSupportTicketUpdateDto,
} from './dto';

type UploadedFile = {
  originalname: string;
  mimetype: string;
  size: number;
  buffer?: Buffer;
};

@ApiTags('Admin Support')
@Controller('admin/support')
@UseGuards(JwtAuthGuard, AdminRoleGuard)
@ApiBearerAuth()
export class AdminSupportController {
  constructor(private readonly adminSupportService: AdminSupportService) {}

  @Get('summary')
  @ApiOperation({ summary: 'Get support ticket summary metrics' })
  @ApiResponse({ status: 200, type: AdminSupportSummaryResponseDto })
  getSummary(
    @Query() query: AdminSupportQueryDto,
  ): Promise<AdminSupportSummaryResponseDto> {
    return this.adminSupportService.getSummary(query);
  }

  @Get('tickets')
  @ApiOperation({ summary: 'List support tickets across the platform' })
  @ApiResponse({ status: 200, type: AdminSupportTicketsResponseDto })
  getTickets(
    @Query() query: AdminSupportQueryDto,
  ): Promise<AdminSupportTicketsResponseDto> {
    return this.adminSupportService.getTickets(query);
  }

  @Get('tickets/:ticketId')
  @ApiOperation({ summary: 'Get support ticket detail with message thread' })
  @ApiResponse({ status: 200, type: AdminSupportTicketDetailResponseDto })
  @ApiNotFoundResponse({ description: 'Support ticket not found' })
  getTicket(
    @Param('ticketId') ticketId: string,
  ): Promise<AdminSupportTicketDetailResponseDto> {
    return this.adminSupportService.getTicket(ticketId);
  }

  @Patch('tickets/:ticketId')
  @ApiOperation({ summary: 'Update a support ticket' })
  @ApiResponse({ status: 200, type: AdminSupportTicketDetailResponseDto })
  updateTicket(
    @Param('ticketId') ticketId: string,
    @Body() body: AdminSupportTicketUpdateDto,
  ): Promise<AdminSupportTicketDetailResponseDto> {
    return this.adminSupportService.updateTicket(ticketId, body);
  }

  @Post('tickets/:ticketId/replies')
  @ApiOperation({ summary: 'Add an admin reply to a support ticket' })
  @ApiResponse({ status: 200, type: AdminSupportTicketDetailResponseDto })
  replyToTicket(
    @Param('ticketId') ticketId: string,
    @Body() body: AdminSupportReplyDto,
    @Req() req: any,
  ): Promise<AdminSupportTicketDetailResponseDto> {
    return this.adminSupportService.replyToTicket(
      ticketId,
      body,
      req?.user?._id,
    );
  }

  @Post('tickets/:ticketId/notes')
  @ApiOperation({ summary: 'Add an internal note to a support ticket' })
  @ApiResponse({ status: 200, type: AdminSupportTicketDetailResponseDto })
  addNote(
    @Param('ticketId') ticketId: string,
    @Body() body: AdminSupportNoteDto,
    @Req() req: any,
  ): Promise<AdminSupportTicketDetailResponseDto> {
    return this.adminSupportService.addNote(ticketId, body, req?.user?._id);
  }

  @Post('tickets/:ticketId/attachments')
  @UseInterceptors(FilesInterceptor('attachments', 5))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        attachments: {
          type: 'array',
          items: { type: 'string', format: 'binary' },
        },
      },
    },
  })
  @ApiOperation({ summary: 'Upload admin attachments to a support ticket' })
  addAttachments(
    @Param('ticketId') ticketId: string,
    @UploadedFiles() files: UploadedFile[],
  ): Promise<AdminSupportTicketDetailResponseDto> {
    return this.adminSupportService.addAttachments(ticketId, files ?? []);
  }
}

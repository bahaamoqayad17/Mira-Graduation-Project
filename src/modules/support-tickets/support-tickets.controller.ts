import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { FilesInterceptor } from '@nestjs/platform-express';
import { Types } from 'mongoose';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { MemberRolesGuard } from '../../auth/guards/member-roles.guard';
import { MemberRoles } from '../../auth/decorators/member-roles.decorator';
import { GetUser } from '../../auth/decorators/get-user.decorator';
import { GetBusinessId } from '../businesses/decorators/get-business-id.decorator';
import { SupportTicketsService } from './support-tickets.service';
import { CreateSupportTicketDto } from './dto/create-support-ticket.dto';
import { CreateSupportTicketMessageDto } from './dto/create-support-ticket-message.dto';
import { UpdateSupportTicketDto } from './dto/update-support-ticket.dto';
import { UpdateSupportTicketStatusDto } from './dto/update-support-ticket-status.dto';

type UploadedFile = {
  originalname: string;
  mimetype: string;
  size: number;
  buffer?: Buffer;
};

type DashboardRequest = {
  member?: {
    _id?: unknown;
    role?: string;
    isBookableProvider?: boolean;
  };
};

@ApiTags('Support Tickets')
@Controller()
@UseGuards(JwtAuthGuard, MemberRolesGuard)
@MemberRoles('admin', 'owner', 'manager', 'staff')
@ApiBearerAuth()
export class SupportTicketsController {
  constructor(private readonly supportTicketsService: SupportTicketsService) {}

  @Post('support-tickets')
  @UseInterceptors(FilesInterceptor('attachments', 5))
  @ApiConsumes('application/json', 'multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        customer: { type: 'string' },
        conversation: { type: 'string' },
        reportedByType: {
          type: 'string',
          enum: ['business', 'provider', 'internal'],
        },
        title: { type: 'string' },
        description: { type: 'string' },
        issueType: { type: 'string' },
        severity: { type: 'string' },
        tags: {
          type: 'array',
          items: { type: 'string' },
        },
        sourcePage: { type: 'string' },
        context: { type: 'object' },
        attachments: {
          type: 'array',
          items: { type: 'string', format: 'binary' },
        },
      },
      required: ['title', 'description'],
    },
  })
  @ApiOperation({ summary: 'Create a support ticket' })
  async createSupportTicket(
    @GetBusinessId() businessId: Types.ObjectId,
    @GetUser() user: { _id: Types.ObjectId },
    @Req() req: DashboardRequest,
    @Body() dto: CreateSupportTicketDto,
    @UploadedFiles() files?: UploadedFile[],
  ) {
    return this.supportTicketsService.createSupportTicket(
      dto,
      files ?? [],
      this.buildSupportTicketActor(businessId, user, req),
    );
  }

  @Get('support-tickets')
  @ApiOperation({ summary: 'List support tickets' })
  listSupportTickets(@GetBusinessId() businessId: Types.ObjectId) {
    return this.supportTicketsService.listSupportTickets(businessId);
  }

  @Get('support-tickets/:id')
  @ApiOperation({ summary: 'Get support ticket' })
  getSupportTicket(
    @GetBusinessId() businessId: Types.ObjectId,
    @Param('id') id: string,
  ) {
    return this.supportTicketsService.getSupportTicket(id, businessId);
  }

  @Get('support-tickets/:id/messages')
  @ApiOperation({ summary: 'List support ticket messages' })
  listSupportTicketMessages(
    @GetBusinessId() businessId: Types.ObjectId,
    @Param('id') id: string,
  ) {
    return this.supportTicketsService.listSupportTicketMessages(
      id,
      businessId,
    );
  }

  @Post('support-tickets/:id/messages')
  @UseInterceptors(FilesInterceptor('attachments', 5))
  @ApiConsumes('application/json', 'multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        senderType: {
          type: 'string',
          enum: ['business', 'provider', 'internal'],
        },
        message: { type: 'string' },
        isInternal: { type: 'boolean' },
        attachments: {
          type: 'array',
          items: { type: 'string', format: 'binary' },
        },
      },
      required: ['message'],
    },
  })
  @ApiOperation({ summary: 'Create a support ticket message' })
  createSupportTicketMessage(
    @GetBusinessId() businessId: Types.ObjectId,
    @GetUser() user: { _id: Types.ObjectId },
    @Req() req: DashboardRequest,
    @Param('id') id: string,
    @Body() dto: CreateSupportTicketMessageDto,
    @UploadedFiles() files?: UploadedFile[],
  ) {
    return this.supportTicketsService.createSupportTicketMessage(
      id,
      dto,
      files ?? [],
      this.buildSupportTicketActor(businessId, user, req),
    );
  }

  @Patch('support-tickets/:id')
  @ApiOperation({ summary: 'Update support ticket' })
  updateSupportTicket(
    @GetBusinessId() businessId: Types.ObjectId,
    @Param('id') id: string,
    @Body() dto: UpdateSupportTicketDto,
  ) {
    return this.supportTicketsService.updateSupportTicket(id, dto, businessId);
  }

  @Patch('support-tickets/:id/status')
  @ApiOperation({ summary: 'Update support ticket status' })
  updateSupportTicketStatus(
    @GetBusinessId() businessId: Types.ObjectId,
    @Param('id') id: string,
    @Body() dto: UpdateSupportTicketStatusDto,
  ) {
    return this.supportTicketsService.updateSupportTicketStatus(
      id,
      dto.status,
      businessId,
    );
  }

  @Post('support-tickets/:id/attachments')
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
  @ApiOperation({ summary: 'Upload support ticket attachments' })
  addSupportTicketAttachments(
    @Param('id') id: string,
    @UploadedFiles() files: UploadedFile[],
  ) {
    return this.supportTicketsService.addAttachments(
      'support-ticket',
      id,
      files ?? [],
      'unknown',
    );
  }

  private buildSupportTicketActor(
    businessId: Types.ObjectId,
    user: { _id: Types.ObjectId },
    req: DashboardRequest,
  ) {
    if (!req.member?._id) {
      throw new BadRequestException(
        'Support tickets can only be created by business members.',
      );
    }

    const memberId = this.toObjectId(req.member?._id);
    const defaultSenderType: 'business' | 'provider' =
      req.member?.isBookableProvider ||
      req.member?.role === 'staff' ||
      req.member?.role === 'provider'
        ? 'provider'
        : 'business';

    return {
      businessId,
      userId: this.toObjectId(user._id),
      ...(memberId ? { memberId } : {}),
      defaultSenderType,
    };
  }

  private toObjectId(value: unknown): Types.ObjectId {
    if (value instanceof Types.ObjectId) {
      return value;
    }
    return new Types.ObjectId(String(value));
  }
}

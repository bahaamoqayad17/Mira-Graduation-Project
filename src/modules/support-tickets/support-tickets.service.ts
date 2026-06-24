import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { promises as fs } from 'fs';
import * as path from 'path';
import {
  SupportTicket,
  SupportTicketDocument,
} from './schemas/support-ticket.schema';
import {
  SupportTicketMessage,
  SupportTicketMessageDocument,
} from './schemas/support-ticket-message.schema';
import {
  SupportTicketAttachment,
  SupportTicketUploadedByType,
} from './schemas/support-ticket-attachment.embedded';
import { CreateSupportTicketDto } from './dto/create-support-ticket.dto';
import { CreateSupportTicketMessageDto } from './dto/create-support-ticket-message.dto';
import { UpdateSupportTicketDto } from './dto/update-support-ticket.dto';

type UploadedFile = {
  originalname: string;
  mimetype: string;
  size: number;
  buffer?: Buffer;
};

type SupportTicketOwnerType = 'support-ticket' | 'support-ticket-message';

export type SupportTicketActor = {
  businessId: Types.ObjectId;
  userId: Types.ObjectId;
  memberId?: Types.ObjectId;
  defaultSenderType?: 'business' | 'provider' | 'internal';
};

const MAX_ATTACHMENT_COUNT = 5;
const MAX_ATTACHMENT_SIZE_BYTES = 10 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

const SUPPORT_TICKET_REPORTED_BY_TYPES = ['business', 'provider', 'internal'] as const;

@Injectable()
export class SupportTicketsService {
  private readonly uploadRoot = path.join(process.cwd(), 'uploads', 'feedback');

  constructor(
    @InjectModel(SupportTicket.name)
    private supportTicketModel: Model<SupportTicketDocument>,
    @InjectModel(SupportTicketMessage.name)
    private supportTicketMessageModel: Model<SupportTicketMessageDocument>,
    private configService: ConfigService,
  ) {}

  async createSupportTicket(
    dto: CreateSupportTicketDto,
    files: UploadedFile[] = [],
    actor?: SupportTicketActor,
  ) {
    if (!actor) {
      throw new BadRequestException(
        'Support tickets must be created from the business dashboard.',
      );
    }
    const reportedByType = this.resolveDashboardSenderType(
      dto.reportedByType,
      actor.defaultSenderType,
    );
    this.assertActorAllowed(actor, reportedByType);
    const ticket = await this.supportTicketModel.create(
      this.normalizeObjectIds({
        ...dto,
        business: actor.businessId.toString(),
        reportedByUser: actor.userId.toString(),
        reportedByMember: actor.memberId?.toString(),
        reportedByType,
      }),
    );
    const message = await this.createSupportTicketMessage(
      ticket._id.toString(),
      {
        senderType: reportedByType,
        message: dto.description,
        isInternal: false,
      },
      files,
      actor,
    );

    return {
      ...ticket.toObject(),
      firstMessage: message,
    };
  }

  listSupportTickets(businessId?: Types.ObjectId) {
    return this.supportTicketModel
      .find(businessId ? { business: businessId } : {})
      .sort({ createdAt: -1 })
      .exec();
  }

  async getSupportTicket(id: string, businessId?: Types.ObjectId) {
    const query: Record<string, unknown> = { _id: id };
    if (businessId) {
      query.business = businessId;
    }
    const doc = await this.supportTicketModel.findOne(query).exec();
    if (!doc) throw new NotFoundException('Support ticket not found');
    return doc;
  }

  async listSupportTicketMessages(
    ticketId: string,
    businessId?: Types.ObjectId,
  ) {
    const ticket = await this.getSupportTicket(ticketId, businessId);
    return this.supportTicketMessageModel
      .find({ ticket: ticket._id })
      .sort({ createdAt: 1 })
      .exec();
  }

  async createSupportTicketMessage(
    ticketId: string,
    dto: CreateSupportTicketMessageDto,
    files: UploadedFile[] = [],
    actor?: SupportTicketActor,
  ) {
    const ticket = await this.getSupportTicket(ticketId, actor?.businessId);
    const senderType = this.resolveDashboardSenderType(
      dto.senderType,
      actor?.defaultSenderType,
    );
    this.assertActorAllowed(actor, senderType);
    const message = await this.supportTicketMessageModel.create(
      this.normalizeObjectIds({
        ticket: ticket._id.toString(),
        business: this.objectIdToString(ticket.business),
        senderType,
        senderUser: actor?.userId.toString(),
        message: dto.message,
        isInternal: dto.isInternal === true,
      }),
    );

    if (!files.length) {
      return message;
    }

    return this.addAttachments(
      'support-ticket-message',
      message._id.toString(),
      files,
      this.toAttachmentUploadedByType(senderType),
    );
  }

  async updateSupportTicket(
    id: string,
    dto: UpdateSupportTicketDto,
    businessId?: Types.ObjectId,
  ) {
    const query: Record<string, unknown> = { _id: id };
    if (businessId) {
      query.business = businessId;
    }
    const updated = await this.supportTicketModel
      .findOneAndUpdate(query, dto, { new: true })
      .exec();
    if (!updated) throw new NotFoundException('Support ticket not found');
    return updated;
  }

  async updateSupportTicketStatus(
    id: string,
    status: string,
    businessId?: Types.ObjectId,
  ) {
    return this.updateSupportTicket(id, { status }, businessId);
  }

  async addAttachments(
    ownerType: SupportTicketOwnerType,
    ownerId: string,
    files: UploadedFile[],
    uploadedByType: SupportTicketUploadedByType = 'unknown',
  ) {
    if (!files.length) {
      throw new BadRequestException('At least one attachment is required');
    }
    if (files.length > MAX_ATTACHMENT_COUNT) {
      throw new BadRequestException(
        `A maximum of ${MAX_ATTACHMENT_COUNT} attachments is allowed`,
      );
    }

    const owner = await this.getOwnerDocument(ownerType, ownerId);
    const existingCount = owner.attachments?.length ?? 0;
    if (existingCount + files.length > MAX_ATTACHMENT_COUNT) {
      throw new BadRequestException(
        `A maximum of ${MAX_ATTACHMENT_COUNT} attachments is allowed`,
      );
    }

    const attachments = await Promise.all(
      files.map((file) =>
        this.storeAttachment(ownerType, ownerId, file, uploadedByType),
      ),
    );

    owner.attachments = [...(owner.attachments ?? []), ...attachments];
    await owner.save();
    return owner;
  }

  private async getOwnerDocument(
    ownerType: SupportTicketOwnerType,
    ownerId: string,
  ) {
    if (!Types.ObjectId.isValid(ownerId)) {
      throw new BadRequestException('Invalid ticket or message ID');
    }

    if (ownerType === 'support-ticket-message') {
      const doc = await this.supportTicketMessageModel.findById(ownerId).exec();
      if (!doc) throw new NotFoundException('Support ticket message not found');
      return doc;
    }
    return this.getSupportTicket(ownerId);
  }

  private async storeAttachment(
    ownerType: SupportTicketOwnerType,
    ownerId: string,
    file: UploadedFile,
    uploadedByType: SupportTicketUploadedByType,
  ): Promise<SupportTicketAttachment> {
    if (!file.buffer) {
      throw new BadRequestException('Attachment file data is missing');
    }
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      throw new BadRequestException(
        'Only jpg, png, webp, and pdf attachments are allowed',
      );
    }
    if (file.size > MAX_ATTACHMENT_SIZE_BYTES) {
      throw new BadRequestException('Attachment must be 10MB or smaller');
    }

    const safeName = path
      .basename(file.originalname || 'attachment')
      .replace(/[^a-zA-Z0-9._-]+/g, '-');
    const fileName = `${Date.now()}-${Math.random().toString(16).slice(2)}-${safeName}`;
    const storageKey = path.join(ownerType, ownerId, fileName);
    const absolutePath = path.join(this.uploadRoot, storageKey);

    await fs.mkdir(path.dirname(absolutePath), { recursive: true });
    await fs.writeFile(absolutePath, file.buffer);

    return {
      fileName: file.originalname || fileName,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      storageKey: storageKey.replace(/\\/g, '/'),
      url: this.buildAttachmentUrl(storageKey),
      uploadedByType,
      uploadedAt: new Date(),
    };
  }

  private buildAttachmentUrl(storageKey: string): string {
    const publicBase =
      this.configService
        .get<string>('PUBLIC_API_BASE_URL')
        ?.replace(/\/$/, '') || '';
    const normalizedKey = storageKey.replace(/\\/g, '/');
    return `${publicBase}/uploads/feedback/${normalizedKey}`;
  }

  private normalizeObjectIds<T extends object>(dto: T): T {
    const normalized = Object.assign({}, dto) as Record<string, unknown>;
    for (const key of [
      'business',
      'customer',
      'conversation',
      'reportedByUser',
      'reportedByMember',
      'ticket',
      'senderUser',
      'senderCustomer',
    ]) {
      const value = normalized[key];
      if (typeof value === 'string' && Types.ObjectId.isValid(value)) {
        normalized[key] = new Types.ObjectId(value);
      }
    }
    return normalized as T;
  }

  private objectIdToString(value: unknown): string | undefined {
    if (!value) return undefined;
    if (value instanceof Types.ObjectId) return value.toString();
    if (typeof value === 'string') return value;
    if (typeof value === 'object' && '_id' in value) {
      return this.objectIdToString((value as { _id?: unknown })._id);
    }
    return undefined;
  }

  private resolveDashboardSenderType(
    value?: string,
    fallback: 'business' | 'provider' | 'internal' = 'business',
  ): 'business' | 'provider' | 'internal' {
    const normalizedValue =
      value as
        | (typeof SUPPORT_TICKET_REPORTED_BY_TYPES)[number]
        | undefined;

    if (
      normalizedValue &&
      SUPPORT_TICKET_REPORTED_BY_TYPES.includes(normalizedValue)
    ) {
      return normalizedValue;
    }
    return fallback;
  }

  private assertActorAllowed(
    actor: SupportTicketActor | undefined,
    senderType: 'business' | 'provider' | 'internal',
  ): void {
    if (senderType === 'internal') {
      return;
    }

    if (!actor?.memberId) {
      throw new BadRequestException(
        'Support tickets are only available to business members.',
      );
    }
  }

  private toAttachmentUploadedByType(
    senderType?: string,
  ): SupportTicketUploadedByType {
    if (senderType === 'provider') return 'provider';
    if (senderType === 'business' || senderType === 'internal') {
      return 'internal';
    }
    return 'unknown';
  }
}

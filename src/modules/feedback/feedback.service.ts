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
import { createHmac, randomBytes, timingSafeEqual } from 'crypto';
import { Booking, BookingDocument } from '../bookings/schemas/booking.schema';
import {
  Customer,
  CustomerDocument,
} from '../customers/schemas/customer.schema';
import { Member, MemberDocument } from '../users/schemas/member.schema';
import {
  Conversation,
  ConversationDocument,
} from '../conversations/schemas/conversation.schema';
import {
  CustomerFeedback,
  CustomerFeedbackDocument,
} from './schemas/customer-feedback.schema';
import {
  ProviderFeedback,
  ProviderFeedbackDocument,
} from './schemas/provider-feedback.schema';
import {
  FeedbackAttachment,
  FeedbackUploadedByType,
} from './schemas/feedback-attachment.embedded';
import { CreateCustomerFeedbackDto } from './dto/create-customer-feedback.dto';
import { CreateProviderFeedbackDto } from './dto/create-provider-feedback.dto';

type UploadedFile = {
  originalname: string;
  mimetype: string;
  size: number;
  buffer?: Buffer;
};

type FeedbackOwnerType = 'customer' | 'provider';
type FeedbackTriggerToolCall = {
  name: string;
  arguments?: unknown;
  result?: unknown;
};
type CustomerFeedbackTokenPayload = {
  v: 1;
  type?: 'customer_feedback';
  businessId: string;
  customerId?: string;
  conversationId?: string;
  completedBookingFlows?: number;
  source?:
    | 'mira_followup'
    | 'qr_code'
    | 'manual_link'
    | 'public_link'
    | 'dashboard';
  issuedAt: string;
  nonce: string;
};
type ProviderFeedbackTokenPayload = {
  v: 1;
  type: 'provider_feedback';
  businessId?: string;
  providerUserId?: string;
  providerMemberId?: string;
  source: 'qr_code' | 'manual_link' | 'public_link' | 'dashboard';
  issuedAt: string;
  nonce: string;
};
const MAX_ATTACHMENT_COUNT = 5;
const MAX_ATTACHMENT_SIZE_BYTES = 10 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

@Injectable()
export class FeedbackService {
  private readonly uploadRoot = path.join(process.cwd(), 'uploads', 'feedback');

  constructor(
    @InjectModel(CustomerFeedback.name)
    private customerFeedbackModel: Model<CustomerFeedbackDocument>,
    @InjectModel(ProviderFeedback.name)
    private providerFeedbackModel: Model<ProviderFeedbackDocument>,
    @InjectModel(Booking.name) private bookingModel: Model<BookingDocument>,
    @InjectModel(Customer.name) private customerModel: Model<CustomerDocument>,
    @InjectModel(Member.name) private memberModel: Model<MemberDocument>,
    @InjectModel(Conversation.name)
    private conversationModel: Model<ConversationDocument>,
    private configService: ConfigService,
  ) {}

  createCustomerFeedback(dto: CreateCustomerFeedbackDto) {
    const decodedToken = dto.feedbackToken
      ? this.decodeCustomerFeedbackToken(dto.feedbackToken)
      : undefined;
    const payload: CreateCustomerFeedbackDto = {
      ...dto,
      ...(decodedToken
        ? {
            business: decodedToken.businessId,
            ...(decodedToken.customerId
              ? { customer: decodedToken.customerId }
              : {}),
            ...(decodedToken.conversationId
              ? { conversation: decodedToken.conversationId }
              : {}),
            ...(typeof decodedToken.completedBookingFlows === 'number'
              ? {
                  completedBookingFlows: decodedToken.completedBookingFlows,
                }
              : {}),
            source: decodedToken.source || dto.source || 'mira_followup',
          }
        : {}),
    };

    return this.customerFeedbackModel.create(this.normalizeObjectIds(payload));
  }

  validateCustomerFeedbackToken(token: string): {
    valid: boolean;
    source:
      | 'mira_followup'
      | 'qr_code'
      | 'manual_link'
      | 'public_link'
      | 'dashboard';
    businessSpecific: boolean;
    customerSpecific: boolean;
    completedBookingFlows?: number;
  } {
    if (!token?.trim()) {
      return {
        valid: false,
        source: 'public_link',
        businessSpecific: false,
        customerSpecific: false,
      };
    }

    try {
      const payload = this.decodeCustomerFeedbackToken(token);
      return {
        valid: true,
        source: payload.source || 'mira_followup',
        businessSpecific: Boolean(payload.businessId),
        customerSpecific: Boolean(payload.customerId),
        completedBookingFlows: payload.completedBookingFlows,
      };
    } catch {
      return {
        valid: false,
        source: 'public_link',
        businessSpecific: false,
        customerSpecific: false,
      };
    }
  }

  async createCustomerFeedbackToken(params: {
    businessId: Types.ObjectId;
    customerId?: string;
    source?: string;
    completedBookingFlows?: number;
  }): Promise<{ token: string; url: string }> {
    const source = params.source || 'manual_link';
    if (
      ![
        'mira_followup',
        'qr_code',
        'manual_link',
        'public_link',
        'dashboard',
      ].includes(source)
    ) {
      throw new BadRequestException('Invalid customer feedback source');
    }
    if (params.customerId && !Types.ObjectId.isValid(params.customerId)) {
      throw new BadRequestException('Invalid customer ID');
    }

    let conversationId: Types.ObjectId | undefined;
    if (params.customerId) {
      const customerId = new Types.ObjectId(params.customerId);
      const customer = await this.customerModel
        .exists({ _id: customerId, business: params.businessId })
        .exec();
      if (!customer) {
        throw new BadRequestException(
          'Customer does not belong to this business',
        );
      }
      const conversation = await this.conversationModel
        .findOne({ business: params.businessId, customer: customerId })
        .select('_id')
        .lean()
        .exec();
      const conversationIdString = this.objectIdToString(conversation?._id);
      conversationId = conversationIdString
        ? new Types.ObjectId(conversationIdString)
        : undefined;
    }

    const token = this.createFeedbackToken({
      businessId: params.businessId,
      customerId: params.customerId
        ? new Types.ObjectId(params.customerId)
        : undefined,
      conversationId,
      source: source as CustomerFeedbackTokenPayload['source'],
      completedBookingFlows: params.completedBookingFlows,
    });

    return {
      token,
      url: this.buildCustomerFeedbackLink({ token }),
    };
  }

  createProviderFeedback(dto: CreateProviderFeedbackDto) {
    const decodedToken = dto.feedbackToken
      ? this.decodeProviderFeedbackToken(dto.feedbackToken)
      : undefined;
    const payload: CreateProviderFeedbackDto = {
      ...dto,
      ...(decodedToken
        ? {
            business: decodedToken.businessId,
            providerUser: decodedToken.providerUserId,
            providerMember: decodedToken.providerMemberId,
            source: decodedToken.source || dto.source,
          }
        : {}),
    };

    return this.providerFeedbackModel.create(this.normalizeObjectIds(payload));
  }

  validateProviderFeedbackToken(token: string): {
    valid: boolean;
    source: 'qr_code' | 'manual_link' | 'public_link' | 'dashboard';
    businessSpecific: boolean;
    providerSpecific: boolean;
  } {
    if (!token?.trim()) {
      return {
        valid: false,
        source: 'public_link',
        businessSpecific: false,
        providerSpecific: false,
      };
    }

    try {
      const payload = this.decodeProviderFeedbackToken(token);
      return {
        valid: true,
        source: payload.source,
        businessSpecific: Boolean(payload.businessId),
        providerSpecific: Boolean(
          payload.providerUserId || payload.providerMemberId,
        ),
      };
    } catch {
      return {
        valid: false,
        source: 'public_link',
        businessSpecific: false,
        providerSpecific: false,
      };
    }
  }

  async createProviderFeedbackToken(params: {
    businessId: Types.ObjectId;
    providerUserId?: string;
    providerMemberId?: string;
    source?: string;
  }): Promise<{ token: string; url: string }> {
    const source = params.source || 'manual_link';
    if (
      !['qr_code', 'manual_link', 'public_link', 'dashboard'].includes(source)
    ) {
      throw new BadRequestException('Invalid provider feedback source');
    }
    if (
      params.providerUserId &&
      !Types.ObjectId.isValid(params.providerUserId)
    ) {
      throw new BadRequestException('Invalid provider user ID');
    }
    if (
      params.providerMemberId &&
      !Types.ObjectId.isValid(params.providerMemberId)
    ) {
      throw new BadRequestException('Invalid provider member ID');
    }
    if (params.providerMemberId) {
      const member = await this.memberModel
        .exists({
          _id: new Types.ObjectId(params.providerMemberId),
          business: params.businessId,
          status: 'active',
        })
        .exec();
      if (!member) {
        throw new BadRequestException(
          'Provider member does not belong to this business',
        );
      }
    }
    if (params.providerUserId) {
      const member = await this.memberModel
        .exists({
          user: new Types.ObjectId(params.providerUserId),
          business: params.businessId,
          status: 'active',
        })
        .exec();
      if (!member) {
        throw new BadRequestException(
          'Provider user does not belong to this business',
        );
      }
    }

    const payload: ProviderFeedbackTokenPayload = {
      v: 1,
      type: 'provider_feedback',
      businessId: params.businessId.toString(),
      ...(params.providerUserId
        ? { providerUserId: params.providerUserId }
        : {}),
      ...(params.providerMemberId
        ? { providerMemberId: params.providerMemberId }
        : {}),
      source: source as ProviderFeedbackTokenPayload['source'],
      issuedAt: new Date().toISOString(),
      nonce: randomBytes(12).toString('base64url'),
    };
    const encodedPayload = Buffer.from(JSON.stringify(payload)).toString(
      'base64url',
    );
    const token = `${encodedPayload}.${this.signFeedbackTokenPayload(encodedPayload)}`;
    return {
      token,
      url: this.buildProviderFeedbackLink(token),
    };
  }

  listCustomerFeedback() {
    return this.customerFeedbackModel.find().sort({ createdAt: -1 }).exec();
  }

  listProviderFeedback() {
    return this.providerFeedbackModel.find().sort({ createdAt: -1 }).exec();
  }

  async getCustomerFeedback(id: string) {
    const doc = await this.customerFeedbackModel.findById(id).exec();
    if (!doc) throw new NotFoundException('Customer feedback not found');
    return doc;
  }

  async getProviderFeedback(id: string) {
    const doc = await this.providerFeedbackModel.findById(id).exec();
    if (!doc) throw new NotFoundException('Provider feedback not found');
    return doc;
  }

  async addAttachments(
    ownerType: FeedbackOwnerType,
    ownerId: string,
    files: UploadedFile[],
    uploadedByType: FeedbackUploadedByType = 'unknown',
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

  async buildCustomerFeedbackPromptIfEligible(params: {
    businessId: Types.ObjectId;
    customerId: Types.ObjectId;
    conversationId?: Types.ObjectId;
    toolCalls: FeedbackTriggerToolCall[];
  }): Promise<{
    message: string;
    token: string;
    completedBookingFlows: number;
  } | null> {
    const currentAiBookingDocumentCount = this.countCompletedAiBookingDocuments(
      params.toolCalls,
    );
    if (currentAiBookingDocumentCount === 0) {
      return null;
    }

    const customer = await this.customerModel
      .findOne({ _id: params.customerId, business: params.businessId })
      .exec();
    if (!customer || customer.feedbackPromptedAt) {
      return null;
    }

    const threshold = this.getFeedbackFlowThreshold();
    const hasStoredFlowCount =
      typeof customer.feedbackCompletedBookingFlows === 'number';
    const existingFlowCount = hasStoredFlowCount
      ? customer.feedbackCompletedBookingFlows!
      : Math.max(
          0,
          (await this.countConfirmedBookingFallback(
            params.businessId,
            params.customerId,
          )) - currentAiBookingDocumentCount,
        );
    const completedBookingFlows = existingFlowCount + 1;
    const shouldPrompt = completedBookingFlows >= threshold;
    if (!shouldPrompt) {
      customer.feedbackCompletedBookingFlows = completedBookingFlows;
      await customer.save();
      return null;
    }

    const token =
      customer.feedbackPromptToken ||
      this.createFeedbackToken({
        businessId: params.businessId,
        customerId: params.customerId,
        conversationId: params.conversationId,
        completedBookingFlows,
      });
    const updated = await this.customerModel
      .findOneAndUpdate(
        {
          _id: params.customerId,
          business: params.businessId,
          feedbackPromptedAt: { $exists: false },
        },
        {
          $set: {
            feedbackCompletedBookingFlows: completedBookingFlows,
            feedbackPromptToken: token,
            feedbackPromptedAt: new Date(),
            feedbackPromptedBookingFlowCount: completedBookingFlows,
          },
        },
        { new: true },
      )
      .exec();
    if (!updated) {
      return null;
    }

    const link = this.buildCustomerFeedbackLink({
      token,
    });

    return {
      token,
      completedBookingFlows,
      message:
        `Appreciate you testing it out a bit. Do you see yourself actually using something like this?\n` +
        `If you're open to it, here's a quick 30-second form: ${link}`,
    };
  }

  private async getOwnerDocument(
    ownerType: FeedbackOwnerType,
    ownerId: string,
  ) {
    if (!Types.ObjectId.isValid(ownerId)) {
      throw new BadRequestException('Invalid feedback ID');
    }

    if (ownerType === 'customer') return this.getCustomerFeedback(ownerId);
    if (ownerType === 'provider') {
      return this.getProviderFeedback(ownerId);
    }
    throw new BadRequestException('Unsupported feedback owner type');
  }

  private async storeAttachment(
    ownerType: FeedbackOwnerType,
    ownerId: string,
    file: UploadedFile,
    uploadedByType: FeedbackUploadedByType,
  ): Promise<FeedbackAttachment> {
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
    const publicBase = this.configService.get<string>('PUBLIC_API_BASE_URL');
    const normalizedKey = storageKey.replace(/\\/g, '/');
    return `${publicBase}/uploads/feedback/${normalizedKey}`;
  }

  private normalizeObjectIds<T extends object>(dto: T): T {
    const normalized = Object.assign({}, dto) as Record<string, unknown>;
    for (const key of [
      'business',
      'customer',
      'conversation',
      'providerUser',
      'providerMember',
    ]) {
      const value = normalized[key];
      if (typeof value === 'string' && Types.ObjectId.isValid(value)) {
        normalized[key] = new Types.ObjectId(value);
      }
    }
    return normalized as T;
  }

  private countCompletedAiBookingDocuments(
    toolCalls: FeedbackTriggerToolCall[],
  ): number {
    return toolCalls.reduce((count, toolCall) => {
      if (toolCall.name !== 'schedule_booking') return count;
      const result = this.asRecord(toolCall.result);
      if (result?.success !== true) return count;
      const args = this.asRecord(toolCall.arguments);
      const action = String(args?.action ?? '')
        .toLowerCase()
        .trim();
      if (action !== 'schedule') return count;

      const data = this.asRecord(result.data) ?? {};
      if (data.bookingCreated === false) return count;
      if (data.paymentRequired === true) return count;

      const bookings = Array.isArray(data.bookings) ? data.bookings : [];
      if (bookings.length === 0) {
        return this.isAiBookingSource(data.source) ? count + 1 : count;
      }

      return (
        count +
        bookings.filter((booking) => {
          const bookingRecord = this.asRecord(booking);
          const status = String(bookingRecord?.status ?? '').toLowerCase();
          return (
            (status === 'confirmed' || status === 'completed') &&
            this.isAiBookingSource(bookingRecord?.source)
          );
        }).length
      );
    }, 0);
  }

  private isAiBookingSource(value: unknown): boolean {
    return (
      String(value ?? '')
        .toLowerCase()
        .trim() === 'ai'
    );
  }

  private asRecord(value: unknown): Record<string, unknown> | undefined {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return undefined;
    }
    return value as Record<string, unknown>;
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

  private async countConfirmedBookingFallback(
    businessId: Types.ObjectId,
    customerId: Types.ObjectId,
  ): Promise<number> {
    return this.bookingModel
      .countDocuments({
        business: businessId,
        customer: customerId,
        source: 'ai',
        status: { $in: ['confirmed', 'completed'] },
      })
      .exec();
  }

  private getFeedbackFlowThreshold(): number {
    const raw = Number(
      this.configService.get<string>('CUSTOMER_FEEDBACK_FLOW_THRESHOLD') ?? 4,
    );
    if (!Number.isFinite(raw)) return 4;
    return Math.max(1, Math.min(10, Math.floor(raw)));
  }

  private createFeedbackToken(params: {
    businessId: Types.ObjectId;
    customerId?: Types.ObjectId;
    conversationId?: Types.ObjectId;
    completedBookingFlows?: number;
    source?: CustomerFeedbackTokenPayload['source'];
  }): string {
    const payload: CustomerFeedbackTokenPayload = {
      v: 1,
      type: 'customer_feedback',
      businessId: params.businessId.toString(),
      ...(params.customerId
        ? { customerId: params.customerId.toString() }
        : {}),
      ...(params.conversationId
        ? { conversationId: params.conversationId.toString() }
        : {}),
      ...(typeof params.completedBookingFlows === 'number'
        ? { completedBookingFlows: params.completedBookingFlows }
        : {}),
      source: params.source || 'mira_followup',
      issuedAt: new Date().toISOString(),
      nonce: randomBytes(12).toString('base64url'),
    };
    const encodedPayload = Buffer.from(JSON.stringify(payload)).toString(
      'base64url',
    );
    return `${encodedPayload}.${this.signFeedbackTokenPayload(encodedPayload)}`;
  }

  private buildCustomerFeedbackLink(params: { token: string }): string {
    return this.buildFeedbackLink('/feedback/customer', params.token);
  }

  private buildProviderFeedbackLink(token: string): string {
    return this.buildFeedbackLink('/feedback/provider', token);
  }

  private buildFeedbackLink(route: string, token: string): string {
    const base =
      this.configService.get<string>('PUBLIC_APP_BASE_URL')?.trim() || route;
    const normalizedBase = base.replace(/\/$/, '');
    const path = route.startsWith('/') ? route : `/${route}`;
    const linkBase =
      normalizedBase === route || normalizedBase.endsWith(path)
        ? normalizedBase
        : `${normalizedBase}${path}`;
    const url = new URL(
      linkBase.startsWith('http') ? linkBase : `http://local${linkBase}`,
    );
    url.searchParams.set('token', token);

    if (linkBase.startsWith('http')) {
      return url.toString();
    }

    return `${url.pathname}${url.search}`;
  }

  private decodeCustomerFeedbackToken(
    token: string,
  ): CustomerFeedbackTokenPayload {
    const [encodedPayload, signature] = token.split('.');
    if (!encodedPayload || !signature) {
      throw new BadRequestException('Invalid customer feedback token');
    }

    const expectedSignature = this.signFeedbackTokenPayload(encodedPayload);
    const providedSignatureBuffer = Buffer.from(signature);
    const expectedSignatureBuffer = Buffer.from(expectedSignature);
    if (
      providedSignatureBuffer.length !== expectedSignatureBuffer.length ||
      !timingSafeEqual(providedSignatureBuffer, expectedSignatureBuffer)
    ) {
      throw new BadRequestException('Invalid customer feedback token');
    }

    let payload: CustomerFeedbackTokenPayload;
    try {
      payload = JSON.parse(
        Buffer.from(encodedPayload, 'base64url').toString('utf8'),
      ) as CustomerFeedbackTokenPayload;
    } catch {
      throw new BadRequestException('Invalid customer feedback token');
    }

    if (
      payload.v !== 1 ||
      (payload.type && payload.type !== 'customer_feedback') ||
      !Types.ObjectId.isValid(payload.businessId) ||
      (payload.customerId && !Types.ObjectId.isValid(payload.customerId)) ||
      (payload.conversationId &&
        !Types.ObjectId.isValid(payload.conversationId)) ||
      (payload.completedBookingFlows !== undefined &&
        !Number.isFinite(payload.completedBookingFlows)) ||
      (payload.source &&
        ![
          'mira_followup',
          'qr_code',
          'manual_link',
          'public_link',
          'dashboard',
        ].includes(payload.source))
    ) {
      throw new BadRequestException('Invalid customer feedback token');
    }

    return payload;
  }

  private decodeProviderFeedbackToken(
    token: string,
  ): ProviderFeedbackTokenPayload {
    const [encodedPayload, signature] = token.split('.');
    if (!encodedPayload || !signature) {
      throw new BadRequestException('Invalid provider feedback token');
    }

    const expectedSignature = this.signFeedbackTokenPayload(encodedPayload);
    const providedSignatureBuffer = Buffer.from(signature);
    const expectedSignatureBuffer = Buffer.from(expectedSignature);
    if (
      providedSignatureBuffer.length !== expectedSignatureBuffer.length ||
      !timingSafeEqual(providedSignatureBuffer, expectedSignatureBuffer)
    ) {
      throw new BadRequestException('Invalid provider feedback token');
    }

    let payload: ProviderFeedbackTokenPayload;
    try {
      payload = JSON.parse(
        Buffer.from(encodedPayload, 'base64url').toString('utf8'),
      ) as ProviderFeedbackTokenPayload;
    } catch {
      throw new BadRequestException('Invalid provider feedback token');
    }

    if (
      payload.v !== 1 ||
      payload.type !== 'provider_feedback' ||
      (payload.businessId && !Types.ObjectId.isValid(payload.businessId)) ||
      (payload.providerUserId &&
        !Types.ObjectId.isValid(payload.providerUserId)) ||
      (payload.providerMemberId &&
        !Types.ObjectId.isValid(payload.providerMemberId)) ||
      !['qr_code', 'manual_link', 'public_link', 'dashboard'].includes(
        payload.source,
      )
    ) {
      throw new BadRequestException('Invalid provider feedback token');
    }

    return payload;
  }

  private signFeedbackTokenPayload(encodedPayload: string): string {
    return createHmac('sha256', this.getFeedbackTokenSecret())
      .update(encodedPayload)
      .digest('base64url');
  }

  private getFeedbackTokenSecret(): string {
    return (
      this.configService.get<string>('FEEDBACK_TOKEN_SECRET') ||
      this.configService.get<string>('CUSTOMER_FEEDBACK_TOKEN_SECRET') ||
      this.configService.get<string>('JWT_SECRET') ||
      'mira-feedback-token-secret'
    );
  }
}

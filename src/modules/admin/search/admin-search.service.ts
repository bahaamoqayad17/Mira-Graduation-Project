import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AuditLog, AuditLogDocument } from '../../../shared/schemas/audit-log.schema';
import { Booking, BookingDocument } from '../../bookings/schemas/booking.schema';
import { Waitlist, WaitlistDocument } from '../../bookings/schemas/waitlist.schema';
import { Business, BusinessDocument } from '../../businesses/schemas/business.schema';
import {
  BusinessSubscription,
  BusinessSubscriptionDocument,
} from '../../businesses/schemas/subscription.schema';
import { Conversation, ConversationDocument } from '../../conversations/schemas/conversation.schema';
import { Customer, CustomerDocument } from '../../customers/schemas/customer.schema';
import {
  CustomerFeedback,
  CustomerFeedbackDocument,
} from '../../feedback/schemas/customer-feedback.schema';
import {
  ProviderFeedback,
  ProviderFeedbackDocument,
} from '../../feedback/schemas/provider-feedback.schema';
import { Payment, PaymentDocument } from '../../payments/schemas/payment.schema';
import {
  SupportTicket,
  SupportTicketDocument,
} from '../../support-tickets/schemas/support-ticket.schema';
import { Member, MemberDocument } from '../../users/schemas/member.schema';
import { User, UserDocument } from '../../users/schemas/user.schema';
import { AdminSearchQueryDto, AdminSearchResponseDto } from './dto';

type SearchResult = {
  type: string;
  id: string;
  title: string;
  subtitle?: string | null;
  href: string;
  matchedFields: string[];
  score: number;
};

@Injectable()
export class AdminSearchService {
  constructor(
    @InjectModel(Business.name)
    private readonly businessModel: Model<BusinessDocument>,
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
    @InjectModel(Member.name)
    private readonly memberModel: Model<MemberDocument>,
    @InjectModel(Customer.name)
    private readonly customerModel: Model<CustomerDocument>,
    @InjectModel(Conversation.name)
    private readonly conversationModel: Model<ConversationDocument>,
    @InjectModel(Booking.name)
    private readonly bookingModel: Model<BookingDocument>,
    @InjectModel(Waitlist.name)
    private readonly waitlistModel: Model<WaitlistDocument>,
    @InjectModel(BusinessSubscription.name)
    private readonly subscriptionModel: Model<BusinessSubscriptionDocument>,
    @InjectModel(Payment.name)
    private readonly paymentModel: Model<PaymentDocument>,
    @InjectModel(SupportTicket.name)
    private readonly supportTicketModel: Model<SupportTicketDocument>,
    @InjectModel(CustomerFeedback.name)
    private readonly customerFeedbackModel: Model<CustomerFeedbackDocument>,
    @InjectModel(ProviderFeedback.name)
    private readonly providerFeedbackModel: Model<ProviderFeedbackDocument>,
    @InjectModel(AuditLog.name)
    private readonly auditLogModel: Model<AuditLogDocument>,
  ) {}

  async search(query: AdminSearchQueryDto): Promise<AdminSearchResponseDto> {
    const rawQuery = query.q?.trim();
    if (!rawQuery) {
      throw new BadRequestException('Search query is required');
    }

    const limit = query.limit ?? 25;
    const perTypeLimit = Math.min(Math.max(Math.ceil(limit / 4), 3), 6);
    const exactObjectId = Types.ObjectId.isValid(rawQuery)
      ? new Types.ObjectId(rawQuery)
      : null;
    const regex = new RegExp(this.escapeRegex(rawQuery), 'i');

    const groups = await Promise.all([
      this.searchBusinesses(rawQuery, regex, exactObjectId, perTypeLimit),
      this.searchOwners(rawQuery, regex, exactObjectId, perTypeLimit),
      this.searchProviders(rawQuery, regex, exactObjectId, perTypeLimit),
      this.searchGuests(rawQuery, regex, exactObjectId, perTypeLimit),
      this.searchConversations(rawQuery, regex, exactObjectId, perTypeLimit),
      this.searchBookings(rawQuery, regex, exactObjectId, perTypeLimit),
      this.searchWaitlist(rawQuery, regex, exactObjectId, perTypeLimit),
      this.searchSubscriptions(rawQuery, regex, exactObjectId, perTypeLimit),
      this.searchPayments(rawQuery, regex, exactObjectId, perTypeLimit),
      this.searchSupportTickets(rawQuery, regex, exactObjectId, perTypeLimit),
      this.searchFeedback(rawQuery, regex, exactObjectId, perTypeLimit),
      this.searchAuditLogs(rawQuery, regex, exactObjectId, perTypeLimit),
    ]);

    const results = groups
      .flat()
      .sort((a, b) => b.score - a.score || a.type.localeCompare(b.type))
      .slice(0, limit)
      .map(({ score, ...result }) => result);

    return {
      query: rawQuery,
      results,
    };
  }

  private async searchBusinesses(
    query: string,
    regex: RegExp,
    exactObjectId: Types.ObjectId | null,
    limit: number,
  ): Promise<SearchResult[]> {
    const rows = await this.businessModel
      .aggregate([
        {
          $lookup: {
            from: 'users',
            localField: 'owner',
            foreignField: '_id',
            as: 'ownerDoc',
          },
        },
        {
          $addFields: {
            ownerDoc: { $arrayElemAt: ['$ownerDoc', 0] },
          },
        },
        {
          $match: {
            $or: [
              { name: regex },
              { email: regex },
              { mobile_number: regex },
              { website: regex },
              { 'twilio.mobileNumber': regex },
              { 'ownerDoc.name': regex },
              { 'ownerDoc.email': regex },
              ...(exactObjectId ? [{ _id: exactObjectId }] : []),
            ],
          },
        },
        { $limit: limit },
      ])
      .exec();

    return (rows as any[]).map((row) => ({
      type: 'business',
      id: String(row._id),
      title: row.name,
      subtitle: [row.email, row.ownerDoc?.name].filter(Boolean).join(' | ') || null,
      href: `/admin/businesses/${String(row._id)}`,
      matchedFields: this.collectMatchedFields(query, [
        ['name', row.name],
        ['email', row.email],
        ['mobile_number', row.mobile_number],
        ['website', row.website],
        ['twilio.mobileNumber', row.twilio?.mobileNumber],
        ['owner.name', row.ownerDoc?.name],
      ]),
      score: this.scoreResult(query, String(row._id), row.name),
    }));
  }

  private async searchOwners(
    query: string,
    regex: RegExp,
    exactObjectId: Types.ObjectId | null,
    limit: number,
  ): Promise<SearchResult[]> {
    const rows = await this.userModel
      .aggregate([
        {
          $match: {
            $or: this.withExactId(
              [
                { name: regex },
                { email: regex },
                { mobile_number: regex },
              ],
              exactObjectId,
            ),
          },
        },
        {
          $lookup: {
            from: 'businesses',
            localField: '_id',
            foreignField: 'owner',
            as: 'ownedBusinesses',
          },
        },
        {
          $match: {
            'ownedBusinesses.0': { $exists: true },
          },
        },
        { $limit: limit },
      ])
      .exec();

    return (rows as any[]).map((row) => ({
      type: 'owner',
      id: String(row._id),
      title: row.name,
      subtitle:
        [row.email, `${(row.ownedBusinesses ?? []).length} businesses`]
          .filter(Boolean)
          .join(' | ') || null,
      href: `/admin/businesses?ownerId=${String(row._id)}`,
      matchedFields: this.collectMatchedFields(query, [
        ['name', row.name],
        ['email', row.email],
        ['mobile_number', row.mobile_number],
      ]),
      score: this.scoreResult(query, String(row._id), row.name),
    }));
  }

  private async searchProviders(
    query: string,
    regex: RegExp,
    exactObjectId: Types.ObjectId | null,
    limit: number,
  ): Promise<SearchResult[]> {
    const rows = await this.memberModel
      .aggregate([
        {
          $lookup: {
            from: 'users',
            localField: 'user',
            foreignField: '_id',
            as: 'userDoc',
          },
        },
        {
          $lookup: {
            from: 'businesses',
            localField: 'business',
            foreignField: '_id',
            as: 'businessDoc',
          },
        },
        {
          $addFields: {
            userDoc: { $arrayElemAt: ['$userDoc', 0] },
            businessDoc: { $arrayElemAt: ['$businessDoc', 0] },
          },
        },
        {
          $match: {
            $or: [
              { providerDisplayName: regex },
              { 'userDoc.name': regex },
              { 'userDoc.email': regex },
              { 'userDoc.mobile_number': regex },
              { 'businessDoc.name': regex },
              ...(exactObjectId ? [{ _id: exactObjectId }] : []),
            ],
          },
        },
        { $limit: limit },
      ])
      .exec();

    return (rows as any[]).map((row) => ({
      type: 'provider',
      id: String(row._id),
      title: row.providerDisplayName || row.userDoc?.name || 'Provider',
      subtitle:
        [row.businessDoc?.name, row.userDoc?.email, row.role]
          .filter(Boolean)
          .join(' | ') || null,
      href: `/admin/providers/${String(row._id)}`,
      matchedFields: this.collectMatchedFields(query, [
        ['providerDisplayName', row.providerDisplayName],
        ['user.name', row.userDoc?.name],
        ['user.email', row.userDoc?.email],
        ['user.mobile_number', row.userDoc?.mobile_number],
        ['business.name', row.businessDoc?.name],
        ['squareTeamMemberId', row.squareTeamMemberId],
      ]),
      score: this.scoreResult(
        query,
        String(row._id),
        row.providerDisplayName || row.userDoc?.name,
      ),
    }));
  }

  private async searchGuests(
    query: string,
    regex: RegExp,
    exactObjectId: Types.ObjectId | null,
    limit: number,
  ): Promise<SearchResult[]> {
    const rows = await this.customerModel
      .aggregate([
        {
          $match: {
            $or: this.withExactId(
              [
                { name: regex },
                { email: regex },
                { mobile_number: regex },
                { squareCustomerId: regex },
              ],
              exactObjectId,
            ),
          },
        },
        {
          $lookup: {
            from: 'businesses',
            localField: 'business',
            foreignField: '_id',
            as: 'businessDoc',
          },
        },
        {
          $addFields: {
            businessDoc: { $arrayElemAt: ['$businessDoc', 0] },
          },
        },
        { $limit: limit },
      ])
      .exec();

    return (rows as any[]).map((row) => ({
      type: 'guest',
      id: String(row._id),
      title: row.name,
      subtitle:
        [row.businessDoc?.name, row.mobile_number, row.email]
          .filter(Boolean)
          .join(' | ') || null,
      href: `/admin/guests/${String(row._id)}`,
      matchedFields: this.collectMatchedFields(query, [
        ['name', row.name],
        ['email', row.email],
        ['mobile_number', row.mobile_number],
        ['business.name', row.businessDoc?.name],
        ['squareCustomerId', row.squareCustomerId],
      ]),
      score: this.scoreResult(query, String(row._id), row.name),
    }));
  }

  private async searchConversations(
    query: string,
    regex: RegExp,
    exactObjectId: Types.ObjectId | null,
    limit: number,
  ): Promise<SearchResult[]> {
    const rows = await this.conversationModel
      .aggregate([
        {
          $lookup: {
            from: 'customers',
            localField: 'customer',
            foreignField: '_id',
            as: 'customerDoc',
          },
        },
        {
          $lookup: {
            from: 'businesses',
            localField: 'business',
            foreignField: '_id',
            as: 'businessDoc',
          },
        },
        {
          $addFields: {
            customerDoc: { $arrayElemAt: ['$customerDoc', 0] },
            businessDoc: { $arrayElemAt: ['$businessDoc', 0] },
          },
        },
        {
          $match: {
            $or: [
              { status: regex },
              { channel: regex },
              { lastMessagePreview: regex },
              { 'customerDoc.name': regex },
              { 'customerDoc.mobile_number': regex },
              { 'businessDoc.name': regex },
              ...(exactObjectId ? [{ _id: exactObjectId }] : []),
            ],
          },
        },
        { $limit: limit },
      ])
      .exec();

    return (rows as any[]).map((row) => ({
      type: 'conversation',
      id: String(row._id),
      title: row.customerDoc?.name || `Conversation ${String(row._id).slice(-6)}`,
      subtitle:
        [row.businessDoc?.name, row.channel, row.lastMessagePreview]
          .filter(Boolean)
          .join(' | ') || null,
      href: `/admin/conversations/${String(row._id)}`,
      matchedFields: this.collectMatchedFields(query, [
        ['customer.name', row.customerDoc?.name],
        ['customer.mobile_number', row.customerDoc?.mobile_number],
        ['business.name', row.businessDoc?.name],
        ['lastMessagePreview', row.lastMessagePreview],
        ['channel', row.channel],
      ]),
      score: this.scoreResult(query, String(row._id), row.customerDoc?.name),
    }));
  }

  private async searchBookings(
    query: string,
    regex: RegExp,
    exactObjectId: Types.ObjectId | null,
    limit: number,
  ): Promise<SearchResult[]> {
    const rows = await this.bookingModel
      .aggregate([
        {
          $lookup: {
            from: 'customers',
            localField: 'customer',
            foreignField: '_id',
            as: 'customerDoc',
          },
        },
        {
          $lookup: {
            from: 'businesses',
            localField: 'business',
            foreignField: '_id',
            as: 'businessDoc',
          },
        },
        {
          $addFields: {
            customerDoc: { $arrayElemAt: ['$customerDoc', 0] },
            businessDoc: { $arrayElemAt: ['$businessDoc', 0] },
          },
        },
        {
          $match: {
            $or: [
              { status: regex },
              { source: regex },
              { squareBookingId: regex },
              { notes: regex },
              { 'customerDoc.name': regex },
              { 'businessDoc.name': regex },
              ...(exactObjectId ? [{ _id: exactObjectId }] : []),
            ],
          },
        },
        { $limit: limit },
      ])
      .exec();

    return (rows as any[]).map((row) => ({
      type: 'booking',
      id: String(row._id),
      title: row.customerDoc?.name || `Booking ${String(row._id).slice(-6)}`,
      subtitle:
        [
          row.businessDoc?.name,
          row.status,
          row.startAt ? new Date(row.startAt).toISOString() : null,
        ]
          .filter(Boolean)
          .join(' | ') || null,
      href: `/admin/bookings/${String(row._id)}`,
      matchedFields: this.collectMatchedFields(query, [
        ['customer.name', row.customerDoc?.name],
        ['business.name', row.businessDoc?.name],
        ['status', row.status],
        ['source', row.source],
        ['squareBookingId', row.squareBookingId],
        ['notes', row.notes],
      ]),
      score: this.scoreResult(query, String(row._id), row.customerDoc?.name),
    }));
  }

  private async searchWaitlist(
    query: string,
    regex: RegExp,
    exactObjectId: Types.ObjectId | null,
    limit: number,
  ): Promise<SearchResult[]> {
    const rows = await this.waitlistModel
      .aggregate([
        {
          $lookup: {
            from: 'customers',
            localField: 'customer',
            foreignField: '_id',
            as: 'customerDoc',
          },
        },
        {
          $lookup: {
            from: 'businesses',
            localField: 'business',
            foreignField: '_id',
            as: 'businessDoc',
          },
        },
        {
          $addFields: {
            customerDoc: { $arrayElemAt: ['$customerDoc', 0] },
            businessDoc: { $arrayElemAt: ['$businessDoc', 0] },
          },
        },
        {
          $match: {
            $or: [
              { status: regex },
              { note: regex },
              { 'customerDoc.name': regex },
              { 'businessDoc.name': regex },
              ...(exactObjectId ? [{ _id: exactObjectId }] : []),
            ],
          },
        },
        { $limit: limit },
      ])
      .exec();

    return (rows as any[]).map((row) => ({
      type: 'waitlist',
      id: String(row._id),
      title: row.customerDoc?.name || `Waitlist ${String(row._id).slice(-6)}`,
      subtitle:
        [row.businessDoc?.name, row.status, row.note]
          .filter(Boolean)
          .join(' | ') || null,
      href: `/admin/bookings?waitlistId=${String(row._id)}`,
      matchedFields: this.collectMatchedFields(query, [
        ['customer.name', row.customerDoc?.name],
        ['business.name', row.businessDoc?.name],
        ['status', row.status],
        ['note', row.note],
      ]),
      score: this.scoreResult(query, String(row._id), row.customerDoc?.name),
    }));
  }

  private async searchSubscriptions(
    query: string,
    regex: RegExp,
    exactObjectId: Types.ObjectId | null,
    limit: number,
  ): Promise<SearchResult[]> {
    const rows = await this.subscriptionModel
      .aggregate([
        {
          $lookup: {
            from: 'businesses',
            localField: 'business',
            foreignField: '_id',
            as: 'businessDoc',
          },
        },
        {
          $addFields: {
            businessDoc: { $arrayElemAt: ['$businessDoc', 0] },
          },
        },
        {
          $match: {
            $or: [
              { status: regex },
              { 'planSnapshot.name': regex },
              { 'stripe.customerId': regex },
              { 'stripe.subscriptionId': regex },
              { 'businessDoc.name': regex },
              ...(exactObjectId ? [{ _id: exactObjectId }] : []),
            ],
          },
        },
        { $limit: limit },
      ])
      .exec();

    return (rows as any[]).map((row) => ({
      type: 'subscription',
      id: String(row._id),
      title: row.businessDoc?.name || `Subscription ${String(row._id).slice(-6)}`,
      subtitle:
        [row.status, row.planSnapshot?.name, row.stripe?.subscriptionId]
          .filter(Boolean)
          .join(' | ') || null,
      href: `/admin/billing/subscriptions/${String(row._id)}`,
      matchedFields: this.collectMatchedFields(query, [
        ['business.name', row.businessDoc?.name],
        ['status', row.status],
        ['planSnapshot.name', row.planSnapshot?.name],
        ['stripe.customerId', row.stripe?.customerId],
        ['stripe.subscriptionId', row.stripe?.subscriptionId],
      ]),
      score: this.scoreResult(query, String(row._id), row.businessDoc?.name),
    }));
  }

  private async searchPayments(
    query: string,
    regex: RegExp,
    exactObjectId: Types.ObjectId | null,
    limit: number,
  ): Promise<SearchResult[]> {
    const rows = await this.paymentModel
      .aggregate([
        {
          $lookup: {
            from: 'customers',
            localField: 'customer',
            foreignField: '_id',
            as: 'customerDoc',
          },
        },
        {
          $lookup: {
            from: 'businesses',
            localField: 'business',
            foreignField: '_id',
            as: 'businessDoc',
          },
        },
        {
          $addFields: {
            customerDoc: { $arrayElemAt: ['$customerDoc', 0] },
            businessDoc: { $arrayElemAt: ['$businessDoc', 0] },
          },
        },
        {
          $match: {
            $or: [
              { status: regex },
              { refundReason: regex },
              { 'stripe.paymentIntentId': regex },
              { 'stripe.customerId': regex },
              { 'customerDoc.name': regex },
              { 'businessDoc.name': regex },
              ...(exactObjectId ? [{ _id: exactObjectId }] : []),
            ],
          },
        },
        { $limit: limit },
      ])
      .exec();

    return (rows as any[]).map((row) => ({
      type: 'payment',
      id: String(row._id),
      title: row.customerDoc?.name || `Payment ${String(row._id).slice(-6)}`,
      subtitle:
        [
          row.businessDoc?.name,
          row.status,
          typeof row.amount === 'number' ? `${row.amount} ${row.currency}` : null,
        ]
          .filter(Boolean)
          .join(' | ') || null,
      href: `/admin/billing/payments/${String(row._id)}`,
      matchedFields: this.collectMatchedFields(query, [
        ['customer.name', row.customerDoc?.name],
        ['business.name', row.businessDoc?.name],
        ['status', row.status],
        ['stripe.paymentIntentId', row.stripe?.paymentIntentId],
        ['stripe.customerId', row.stripe?.customerId],
        ['refundReason', row.refundReason],
      ]),
      score: this.scoreResult(query, String(row._id), row.customerDoc?.name),
    }));
  }

  private async searchSupportTickets(
    query: string,
    regex: RegExp,
    exactObjectId: Types.ObjectId | null,
    limit: number,
  ): Promise<SearchResult[]> {
    const rows = await this.supportTicketModel
      .aggregate([
        {
          $lookup: {
            from: 'businesses',
            localField: 'business',
            foreignField: '_id',
            as: 'businessDoc',
          },
        },
        {
          $lookup: {
            from: 'customers',
            localField: 'customer',
            foreignField: '_id',
            as: 'customerDoc',
          },
        },
        {
          $addFields: {
            businessDoc: { $arrayElemAt: ['$businessDoc', 0] },
            customerDoc: { $arrayElemAt: ['$customerDoc', 0] },
          },
        },
        {
          $match: {
            $or: [
              { title: regex },
              { description: regex },
              { status: regex },
              { severity: regex },
              { issueType: regex },
              { 'businessDoc.name': regex },
              { 'customerDoc.name': regex },
              ...(exactObjectId ? [{ _id: exactObjectId }] : []),
            ],
          },
        },
        { $limit: limit },
      ])
      .exec();

    return (rows as any[]).map((row) => ({
      type: 'support_ticket',
      id: String(row._id),
      title: row.title,
      subtitle:
        [row.businessDoc?.name, row.customerDoc?.name, row.status, row.severity]
          .filter(Boolean)
          .join(' | ') || null,
      href: `/admin/support/tickets/${String(row._id)}`,
      matchedFields: this.collectMatchedFields(query, [
        ['title', row.title],
        ['description', row.description],
        ['status', row.status],
        ['severity', row.severity],
        ['issueType', row.issueType],
        ['business.name', row.businessDoc?.name],
        ['customer.name', row.customerDoc?.name],
      ]),
      score: this.scoreResult(query, String(row._id), row.title),
    }));
  }

  private async searchFeedback(
    query: string,
    regex: RegExp,
    exactObjectId: Types.ObjectId | null,
    limit: number,
  ): Promise<SearchResult[]> {
    const [customerRows, providerRows] = await Promise.all([
      this.customerFeedbackModel
        .aggregate([
          {
            $lookup: {
              from: 'businesses',
              localField: 'business',
              foreignField: '_id',
              as: 'businessDoc',
            },
          },
          {
            $addFields: {
              businessDoc: { $arrayElemAt: ['$businessDoc', 0] },
            },
          },
          {
            $match: {
              $or: [
                { likedMost: regex },
                { confusingOrNeedsImprovement: regex },
                { firstName: regex },
                { lastName: regex },
                { phoneNumber: regex },
                { email: regex },
                { 'businessDoc.name': regex },
                ...(exactObjectId ? [{ _id: exactObjectId }] : []),
              ],
            },
          },
          { $limit: limit },
        ])
        .exec(),
      this.providerFeedbackModel
        .aggregate([
          {
            $lookup: {
              from: 'businesses',
              localField: 'business',
              foreignField: '_id',
              as: 'businessDoc',
            },
          },
          {
            $addFields: {
              businessDoc: { $arrayElemAt: ['$businessDoc', 0] },
            },
          },
          {
            $match: {
              $or: [
                { likedMost: regex },
                { confusingOrNeedsImprovement: regex },
                { firstName: regex },
                { lastName: regex },
                { phoneNumber: regex },
                { email: regex },
                { shopName: regex },
                { 'businessDoc.name': regex },
                ...(exactObjectId ? [{ _id: exactObjectId }] : []),
              ],
            },
          },
          { $limit: limit },
        ])
        .exec(),
    ]);

    const customerResults = (customerRows as any[]).map((row) => ({
      type: 'customer_feedback',
      id: String(row._id),
      title:
        [row.firstName, row.lastName].filter(Boolean).join(' ') ||
        row.businessDoc?.name ||
        'Customer feedback',
      subtitle:
        [row.businessDoc?.name, row.phoneNumber, row.email]
          .filter(Boolean)
          .join(' | ') || null,
      href: `/admin/feedback/${String(row._id)}`,
      matchedFields: this.collectMatchedFields(query, [
        ['firstName', row.firstName],
        ['lastName', row.lastName],
        ['phoneNumber', row.phoneNumber],
        ['email', row.email],
        ['likedMost', row.likedMost],
        ['confusingOrNeedsImprovement', row.confusingOrNeedsImprovement],
        ['business.name', row.businessDoc?.name],
      ]),
      score: this.scoreResult(
        query,
        String(row._id),
        [row.firstName, row.lastName].filter(Boolean).join(' '),
      ),
    }));

    const providerResults = (providerRows as any[]).map((row) => ({
      type: 'provider_feedback',
      id: String(row._id),
      title:
        [row.firstName, row.lastName].filter(Boolean).join(' ') ||
        row.shopName ||
        'Provider feedback',
      subtitle:
        [row.businessDoc?.name, row.shopName, row.phoneNumber, row.email]
          .filter(Boolean)
          .join(' | ') || null,
      href: `/admin/feedback/${String(row._id)}`,
      matchedFields: this.collectMatchedFields(query, [
        ['firstName', row.firstName],
        ['lastName', row.lastName],
        ['phoneNumber', row.phoneNumber],
        ['email', row.email],
        ['shopName', row.shopName],
        ['likedMost', row.likedMost],
        ['confusingOrNeedsImprovement', row.confusingOrNeedsImprovement],
        ['business.name', row.businessDoc?.name],
      ]),
      score: this.scoreResult(
        query,
        String(row._id),
        [row.firstName, row.lastName].filter(Boolean).join(' ') || row.shopName,
      ),
    }));

    return [...customerResults, ...providerResults];
  }

  private async searchAuditLogs(
    query: string,
    regex: RegExp,
    exactObjectId: Types.ObjectId | null,
    limit: number,
  ): Promise<SearchResult[]> {
    const rows = await this.auditLogModel
      .aggregate([
        {
          $lookup: {
            from: 'businesses',
            localField: 'business',
            foreignField: '_id',
            as: 'businessDoc',
          },
        },
        {
          $lookup: {
            from: 'users',
            localField: 'user',
            foreignField: '_id',
            as: 'userDoc',
          },
        },
        {
          $addFields: {
            businessDoc: { $arrayElemAt: ['$businessDoc', 0] },
            userDoc: { $arrayElemAt: ['$userDoc', 0] },
          },
        },
        {
          $match: {
            $or: [
              { action: regex },
              { resource: regex },
              { resourceId: regex },
              { source: regex },
              { correlationId: regex },
              { 'businessDoc.name': regex },
              { 'userDoc.name': regex },
              { 'userDoc.email': regex },
              ...(exactObjectId ? [{ _id: exactObjectId }] : []),
            ],
          },
        },
        { $limit: limit },
      ])
      .exec();

    return (rows as any[]).map((row) => ({
      type: 'audit_log',
      id: String(row._id),
      title: row.action,
      subtitle:
        [row.resource, row.businessDoc?.name, row.userDoc?.name]
          .filter(Boolean)
          .join(' | ') || null,
      href: `/admin/logs?auditLogId=${String(row._id)}`,
      matchedFields: this.collectMatchedFields(query, [
        ['action', row.action],
        ['resource', row.resource],
        ['resourceId', row.resourceId],
        ['source', row.source],
        ['correlationId', row.correlationId],
        ['business.name', row.businessDoc?.name],
        ['user.name', row.userDoc?.name],
        ['user.email', row.userDoc?.email],
      ]),
      score: this.scoreResult(query, String(row._id), row.action),
    }));
  }

  private collectMatchedFields(
    query: string,
    pairs: Array<[string, unknown]>,
  ): string[] {
    const normalized = query.toLowerCase();
    return pairs
      .filter(([, value]) =>
        typeof value === 'string'
          ? value.toLowerCase().includes(normalized)
          : String(value ?? '')
              .toLowerCase()
              .includes(normalized),
      )
      .map(([field]) => field);
  }

  private scoreResult(query: string, id: string, title?: string): number {
    if (id === query) return 100;
    if (title && title.toLowerCase() === query.toLowerCase()) return 90;
    if (title && title.toLowerCase().includes(query.toLowerCase())) return 75;
    return 60;
  }

  private withExactId(
    clauses: Array<Record<string, unknown>>,
    exactObjectId: Types.ObjectId | null,
  ): Array<Record<string, unknown>> {
    return exactObjectId ? [...clauses, { _id: exactObjectId }] : clauses;
  }

  private escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}

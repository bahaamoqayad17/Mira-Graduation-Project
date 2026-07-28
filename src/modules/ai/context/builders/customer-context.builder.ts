import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  Customer,
  CustomerDocument,
} from 'src/modules/customers/schemas/customer.schema';
import {
  Booking,
  BookingDocument,
} from 'src/modules/bookings/schemas/booking.schema';

export interface CustomerContextData {
  _id: string;
  name: string;
  email?: string;
  stripe?: {
    customerId?: string;
    defaultPaymentMethodId?: string;
    brand?: string;
    last4?: string;
  };
  hasSavedBookingCard?: boolean;
  preferences?: string[];
  tags?: string[];
  totalVisits: number;
  lastVisit?: Date;
  totalAmountSpent: number;
  /** Learned: tone, preferred time/service/staff, memory notes */
  tone?: string;
  preferredTimeWindow?: string;
  preferredService?: string;
  preferredStaff?: string;
  preferredContactMethod?: string;
  communicationStyle?: string;
  bookingLeadTime?: string;
  budgetPreference?: string;
  preferredDays?: string[];
  visitGoals?: string[];
  avoidNotes?: string[];
  memoryNotes?: string[];
  inferredNeeds?: string[];
  painPoints?: string[];
  objections?: string[];
  decisionDrivers?: string[];
  engagementLevel?: string;
  bookingInsights?: {
    lastServiceBooked?: string;
    mostFrequentService?: string;
    serviceFrequencyMap?: Record<string, number>;
    preferredCategory?: string;
    categoryFrequencyMap?: Record<string, number>;
    serviceConsistencyScore?: number;
    categoryConsistencyScore?: number;
    lastBookingStatus?: string;
  };
  recentBookings?: Array<{
    bookingId: string;
    serviceName?: string;
    providerName?: string;
    startAt: string;
    endAt: string;
    status: string;
    paymentStatus?: string;
    amount?: number;
    currency?: string;
  }>;
}

@Injectable()
export class CustomerContextBuilder {
  constructor(
    @InjectModel(Customer.name) private customerModel: Model<CustomerDocument>,
    @InjectModel(Booking.name) private bookingModel: Model<BookingDocument>,
  ) {}

  async build(
    customerId: Types.ObjectId,
    businessId: Types.ObjectId,
  ): Promise<CustomerContextData | null> {
    const customer = await this.customerModel
      .findById(customerId)
      .lean()
      .exec();

    if (!customer) {
      return null;
    }

    const bookings = await this.bookingModel
      .find({
        customer: customerId,
        business: businessId,
      })
      .select('amount startAt paymentStatus')
      .sort({ startAt: -1 })
      .lean()
      .exec();

    const upcomingBookings = await this.bookingModel
      .find({
        customer: customerId,
        business: businessId,
        status: { $in: ['pending', 'confirmed', 'in_progress'] },
      })
      .populate('service', 'name')
      .populate({
        path: 'provider',
        select: 'providerDisplayName user',
        populate: { path: 'user', select: 'name' },
      })
      .select(
        'service provider startAt endAt status paymentStatus amount currency',
      )
      .sort({ startAt: -1 })
      .limit(5)
      .lean()
      .exec();

    const totalAmountSpent = bookings
      .filter((b) => b.paymentStatus === 'paid')
      .reduce((sum, b) => sum + b.amount, 0);

    const lastVisit = bookings.length > 0 ? bookings[0].startAt : undefined;
    const totalVisits = bookings.length;

    return {
      _id: customer._id.toString(),
      name: customer.name,
      email: customer.email,
      stripe: customer.stripe,
      hasSavedBookingCard: Boolean(
        customer.stripe?.customerId && customer.stripe?.defaultPaymentMethodId,
      ),
      preferences: customer.preferences,
      tags: customer.tags ?? [],
      totalVisits,
      lastVisit,
      totalAmountSpent,
      tone: customer.tone,
      preferredTimeWindow: customer.preferredTimeWindow,
      preferredService: customer.preferredService,
      preferredStaff: customer.preferredStaff,
      preferredContactMethod: customer.preferredContactMethod,
      communicationStyle: customer.communicationStyle,
      bookingLeadTime: customer.bookingLeadTime,
      budgetPreference: customer.budgetPreference,
      preferredDays: customer.preferredDays,
      visitGoals: customer.visitGoals,
      avoidNotes: customer.avoidNotes,
      memoryNotes: customer.memoryNotes,
      inferredNeeds: customer.inferredNeeds,
      painPoints: customer.painPoints,
      objections: customer.objections,
      decisionDrivers: customer.decisionDrivers,
      engagementLevel: customer.engagementLevel,
      bookingInsights: customer.bookingInsights,
      recentBookings: upcomingBookings.map((booking: any) => ({
        bookingId: booking._id.toString(),
        serviceName:
          booking.service &&
          typeof booking.service === 'object' &&
          'name' in booking.service
            ? String(booking.service.name)
            : undefined,
        providerName:
          booking.provider &&
          typeof booking.provider === 'object' &&
          (('providerDisplayName' in booking.provider &&
            typeof booking.provider.providerDisplayName === 'string' &&
            booking.provider.providerDisplayName) ||
            ('user' in booking.provider &&
            booking.provider.user &&
            typeof booking.provider.user === 'object' &&
            'name' in booking.provider.user &&
            typeof booking.provider.user.name === 'string'
              ? booking.provider.user.name
              : undefined))
            ? String(
                ('providerDisplayName' in booking.provider &&
                typeof booking.provider.providerDisplayName === 'string' &&
                booking.provider.providerDisplayName) ||
                  ('user' in booking.provider &&
                  booking.provider.user &&
                  typeof booking.provider.user === 'object' &&
                  'name' in booking.provider.user &&
                  typeof booking.provider.user.name === 'string'
                    ? booking.provider.user.name
                    : ''),
              )
            : undefined,
        startAt: booking.startAt.toISOString(),
        endAt: booking.endAt.toISOString(),
        status: booking.status,
        paymentStatus: booking.paymentStatus,
        amount: booking.amount,
        currency: booking.currency,
      })),
    };
  }
}

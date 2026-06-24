import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Booking, BookingDocument } from '../bookings/schemas/booking.schema';
import { Customer, CustomerDocument } from './schemas/customer.schema';

type PopulatedBookingForInsights = {
  status?: string;
  startAt?: Date;
  service?: {
    name?: string;
    category?: { name?: string } | null;
  } | null;
};

@Injectable()
export class CustomerBookingInsightsService {
  private readonly logger = new Logger(CustomerBookingInsightsService.name);

  constructor(
    @InjectModel(Customer.name) private customerModel: Model<CustomerDocument>,
    @InjectModel(Booking.name) private bookingModel: Model<BookingDocument>,
  ) {}

  async refreshCustomerInsights(
    customerId: Types.ObjectId | string,
    businessId: Types.ObjectId,
  ): Promise<void> {
    const normalizedCustomerId =
      typeof customerId === 'string'
        ? new Types.ObjectId(customerId)
        : customerId;

    const bookings = (await this.bookingModel
      .find({
        customer: normalizedCustomerId,
        business: businessId,
      })
      .populate({
        path: 'service',
        select: 'name category',
        populate: {
          path: 'category',
          select: 'name',
        },
      })
      .select('status startAt service')
      .sort({ startAt: -1 })
      .lean()
      .exec()) as unknown as PopulatedBookingForInsights[];

    const bookingInsights = this.buildBookingInsights(bookings);

    await this.customerModel
      .updateOne(
        { _id: normalizedCustomerId, business: businessId },
        { $set: { bookingInsights } },
      )
      .exec();
  }

  async refreshCustomerInsightsSafe(
    customerId: Types.ObjectId | string | undefined,
    businessId: Types.ObjectId,
  ): Promise<void> {
    if (!customerId) return;
    try {
      await this.refreshCustomerInsights(customerId, businessId);
    } catch (error) {
      this.logger.warn(
        `Failed to refresh booking insights for customer ${String(customerId)}`,
        error,
      );
    }
  }

  private buildBookingInsights(bookings: PopulatedBookingForInsights[]) {
    const allBookings = bookings.filter((booking) => !!booking.service?.name);
    if (!allBookings.length) {
      return {
        lastServiceBooked: undefined,
        mostFrequentService: undefined,
        serviceFrequencyMap: undefined,
        preferredCategory: undefined,
        categoryFrequencyMap: undefined,
        serviceConsistencyScore: undefined,
        categoryConsistencyScore: undefined,
        lastBookingStatus: undefined,
        updatedAt: new Date(),
      };
    }

    const historicalBookings = allBookings.filter(
      (booking) => booking.status !== 'cancelled',
    );
    const effectiveBookings = historicalBookings.length
      ? historicalBookings
      : allBookings;

    const serviceFrequencyMap = this.countByName(
      effectiveBookings.map((booking) => booking.service?.name ?? ''),
    );
    const categoryFrequencyMap = this.countByName(
      effectiveBookings.map(
        (booking) => booking.service?.category?.name ?? 'Uncategorized',
      ),
    );

    return {
      lastServiceBooked: effectiveBookings[0]?.service?.name,
      mostFrequentService: this.maxKey(serviceFrequencyMap),
      serviceFrequencyMap:
        Object.keys(serviceFrequencyMap).length > 0
          ? serviceFrequencyMap
          : undefined,
      preferredCategory: this.maxKey(categoryFrequencyMap),
      categoryFrequencyMap:
        Object.keys(categoryFrequencyMap).length > 0
          ? categoryFrequencyMap
          : undefined,
      serviceConsistencyScore: this.calculateConsistencyScore(
        effectiveBookings.map((booking) => booking.service?.name ?? ''),
      ),
      categoryConsistencyScore: this.calculateConsistencyScore(
        effectiveBookings.map(
          (booking) => booking.service?.category?.name ?? 'Uncategorized',
        ),
      ),
      lastBookingStatus: allBookings[0]?.status,
      updatedAt: new Date(),
    };
  }

  private countByName(items: string[]): Record<string, number> {
    const out: Record<string, number> = {};
    for (const item of items) {
      const key = item.trim();
      if (!key) continue;
      out[key] = (out[key] ?? 0) + 1;
    }
    return out;
  }

  private maxKey(map: Record<string, number>): string | undefined {
    let bestKey: string | undefined;
    let bestValue = -1;

    for (const [key, value] of Object.entries(map)) {
      if (value > bestValue) {
        bestKey = key;
        bestValue = value;
      }
    }

    return bestKey;
  }

  private calculateConsistencyScore(items: string[]): number | undefined {
    if (!items.length) return undefined;
    const [first] = items;
    if (!first) return undefined;

    let streak = 0;
    for (const item of items) {
      if (item !== first) break;
      streak += 1;
    }

    return Number(Math.min(1, streak / 3).toFixed(2));
  }
}

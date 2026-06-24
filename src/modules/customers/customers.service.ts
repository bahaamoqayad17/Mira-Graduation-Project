import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Customer, CustomerDocument } from './schemas/customer.schema';
import { Booking, BookingDocument } from '../bookings/schemas/booking.schema';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';

@Injectable()
export class CustomersService {
  constructor(
    @InjectModel(Customer.name) private customerModel: Model<CustomerDocument>,
    @InjectModel(Booking.name) private bookingModel: Model<BookingDocument>,
  ) {}

  async create(
    createCustomerDto: CreateCustomerDto,
    businessId: Types.ObjectId,
  ): Promise<CustomerDocument> {
    const customer = new this.customerModel({
      ...createCustomerDto,
      business: businessId,
    });
    try {
      return await customer.save();
    } catch (error) {
      const duplicateKey =
        !!error &&
        typeof error === 'object' &&
        'code' in error &&
        (error as { code?: number }).code === 11000;
      if (!duplicateKey) {
        throw error;
      }

      const existing = await this.findByMobileNumber(
        businessId,
        createCustomerDto.mobile_number,
      );
      if (existing) {
        return existing;
      }

      throw new ConflictException(
        'That phone number is already linked to another customer record. Please use customerId or a different phone number.',
      );
    }
  }

  async findAll(businessId: Types.ObjectId, limit: number): Promise<any[]> {
    if (!businessId) {
      throw new BadRequestException('Business ID is required');
    }

    let customers;

    if (limit === -1) {
      customers = await this.customerModel
        .find({ business: businessId })
        .populate('business', 'name')
        .exec();
    } else {
      customers = await this.customerModel
        .find({ business: businessId })
        .populate('business', 'name')
        .limit(limit)
        .exec();
    }

    const customersWithStats = await Promise.all(
      customers.map(async (customer) => {
        const bookings = await this.bookingModel
          .find({
            customer: customer._id,
            business: businessId,
          })
          .select('amount startAt paymentStatus')
          .sort({ startAt: -1 })
          .exec();

        const totalAmountSpent = bookings
          .filter((booking) => booking.paymentStatus === 'paid')
          .reduce((sum, booking) => sum + booking.amount, 0);

        const lastVisit = bookings.length > 0 ? bookings[0].startAt : null;
        const totalVisits = bookings.length;

        return {
          ...customer.toObject(),
          totalAmountSpent,
          lastVisit,
          totalVisits,
        };
      }),
    );

    return customersWithStats;
  }

  /**
   * Find customer by business and mobile number. Returns null if not found.
   */
  async findByMobileNumber(
    businessId: Types.ObjectId,
    mobile_number: string,
  ): Promise<CustomerDocument | null> {
    const normalized = mobile_number.replace(/\D/g, '');
    if (normalized) {
      const digitPattern = normalized
        .split('')
        .map((digit) => digit.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
        .join('\\D*');
      const customer = await this.customerModel
        .findOne({
          business: businessId,
          mobile_number: { $regex: digitPattern, $options: 'i' },
        })
        .exec();
      if (customer) return customer;
    }

    return this.customerModel
      .findOne({ business: businessId, mobile_number })
      .exec();
  }

  async findOne(id: string, businessId: Types.ObjectId): Promise<any> {
    const customer = await this.customerModel
      .findOne({ _id: id, business: businessId })
      .populate('business', 'name')
      .exec();
    if (!customer) {
      throw new NotFoundException(`Customer with ID ${id} not found`);
    }

    const bookings = await this.bookingModel
      .find({
        customer: customer._id,
        business: businessId,
      })
      .select('amount startAt paymentStatus')
      .sort({ startAt: -1 })
      .exec();

    const totalAmountSpent = bookings
      .filter((booking) => booking.paymentStatus === 'paid')
      .reduce((sum, booking) => sum + booking.amount, 0);

    const lastVisit = bookings.length > 0 ? bookings[0].startAt : null;
    const totalVisits = bookings.length;

    return {
      ...customer.toObject(),
      totalAmountSpent,
      lastVisit,
      totalVisits,
      bookings,
    };
  }

  async update(
    id: string,
    updateCustomerDto: UpdateCustomerDto,
    businessId: Types.ObjectId,
  ): Promise<CustomerDocument> {
    const customer = await this.customerModel
      .findOneAndUpdate({ _id: id, business: businessId }, updateCustomerDto, {
        new: true,
      })
      .populate('business', 'name')
      .exec();
    if (!customer) {
      throw new NotFoundException(`Customer with ID ${id} not found`);
    }
    return customer;
  }

  async remove(id: string, businessId: Types.ObjectId): Promise<void> {
    const result = await this.customerModel
      .findOneAndDelete({ _id: id, business: businessId })
      .exec();
    if (!result) {
      throw new NotFoundException(`Customer with ID ${id} not found`);
    }
  }
}

import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Payment, PaymentDocument } from './schemas/payment.schema';
import { Payout, PayoutDocument } from './schemas/payout.schema';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectModel(Payment.name) private paymentModel: Model<PaymentDocument>,
    @InjectModel(Payout.name) private payoutModel: Model<PayoutDocument>,
  ) {}

  async create(
    createPaymentDto: CreatePaymentDto,
    businessId: Types.ObjectId,
  ): Promise<PaymentDocument> {
    const payment = new this.paymentModel({
      ...createPaymentDto,
      business: businessId,
    });
    return payment.save();
  }

  async findAll(businessId: Types.ObjectId): Promise<any> {
    if (!businessId) {
      throw new BadRequestException('Business ID is required');
    }

    // Fetch all payments
    const payments = await this.paymentModel
      .find({ business: businessId })
      .populate('business', 'name')
      .populate('booking', 'startAt endAt amount')
      .populate('customer', 'name email')
      .sort({ createdAt: -1 })
      .exec();

    // Fetch all payouts
    const payouts = await this.payoutModel
      .find({ business: businessId })
      .populate('business', 'name')
      .sort({ createdAt: -1 })
      .exec();

    return {
      payments: payments.map((payment) => payment.toObject()),
      payouts: payouts.map((payout) => payout.toObject()),
      totalPayments: payments.length,
      totalPayouts: payouts.length,
    };
  }

  async findOne(
    id: string,
    businessId: Types.ObjectId,
  ): Promise<PaymentDocument> {
    const payment = await this.paymentModel
      .findOne({ _id: id, business: businessId })
      .populate('business', 'name')
      .populate('booking', 'startAt endAt amount')
      .populate('customer', 'name email')
      .exec();
    if (!payment) {
      throw new NotFoundException(`Payment with ID ${id} not found`);
    }
    return payment;
  }

  async update(
    id: string,
    updatePaymentDto: UpdatePaymentDto,
    businessId: Types.ObjectId,
  ): Promise<PaymentDocument> {
    const payment = await this.paymentModel
      .findOneAndUpdate({ _id: id, business: businessId }, updatePaymentDto, {
        new: true,
      })
      .populate('business', 'name')
      .populate('booking', 'startAt endAt amount')
      .populate('customer', 'name email')
      .exec();
    if (!payment) {
      throw new NotFoundException(`Payment with ID ${id} not found`);
    }
    return payment;
  }

  async remove(id: string, businessId: Types.ObjectId): Promise<void> {
    const result = await this.paymentModel
      .findOneAndDelete({ _id: id, business: businessId })
      .exec();
    if (!result) {
      throw new NotFoundException(`Payment with ID ${id} not found`);
    }
  }
}

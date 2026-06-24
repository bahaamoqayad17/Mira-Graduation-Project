import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Payout, PayoutDocument } from './schemas/payout.schema';
import { CreatePayoutDto } from './dto/create-payout.dto';
import { UpdatePayoutDto } from './dto/update-payout.dto';

@Injectable()
export class PayoutsService {
  constructor(
    @InjectModel(Payout.name) private payoutModel: Model<PayoutDocument>,
  ) {}

  async create(
    createPayoutDto: CreatePayoutDto,
    businessId: string,
  ): Promise<PayoutDocument> {
    const payout = new this.payoutModel({
      ...createPayoutDto,
      business: businessId,
    });
    return payout.save();
  }

  async findAll(businessId?: string): Promise<PayoutDocument[]> {
    const query = businessId ? { business: businessId } : {};
    return this.payoutModel
      .find(query)
      .populate('business', 'name')
      .sort({ createdAt: -1 })
      .exec();
  }

  async findOne(id: string): Promise<PayoutDocument> {
    const payout = await this.payoutModel
      .findById(id)
      .populate('business', 'name')
      .exec();
    if (!payout) {
      throw new NotFoundException(`Payout with ID ${id} not found`);
    }
    return payout;
  }

  async update(
    id: string,
    updatePayoutDto: UpdatePayoutDto,
  ): Promise<PayoutDocument> {
    const payout = await this.payoutModel
      .findByIdAndUpdate(id, updatePayoutDto, { new: true })
      .populate('business', 'name')
      .exec();
    if (!payout) {
      throw new NotFoundException(`Payout with ID ${id} not found`);
    }
    return payout;
  }

  async remove(id: string): Promise<void> {
    const result = await this.payoutModel.findByIdAndDelete(id).exec();
    if (!result) {
      throw new NotFoundException(`Payout with ID ${id} not found`);
    }
  }
}

import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Waitlist, WaitlistDocument } from './schemas/waitlist.schema';
import { CreateWaitlistDto } from './dto/create-waitlist.dto';
import { UpdateWaitlistStatusDto } from './dto/update-waitlist-status.dto';
import { ChangeWaitlistOrderDto } from './dto/change-waitlist-order.dto';

@Injectable()
export class WaitlistService {
  constructor(
    @InjectModel(Waitlist.name) private waitlistModel: Model<WaitlistDocument>,
  ) {}

  async create(
    businessId: Types.ObjectId,
    dto: CreateWaitlistDto,
  ): Promise<WaitlistDocument> {
    const maxOrder = await this.waitlistModel
      .findOne({ business: businessId })
      .sort({ order: -1 })
      .select('order')
      .lean()
      .exec();
    const nextOrder = (maxOrder?.order ?? -1) + 1;

    const entry = new this.waitlistModel({
      business: businessId,
      customer: new Types.ObjectId(dto.customer),
      service: new Types.ObjectId(dto.service),
      provider: dto.provider ? new Types.ObjectId(dto.provider) : undefined,
      preferredDate: dto.preferredDate
        ? new Date(dto.preferredDate)
        : undefined,
      preferredTimeRanges: dto.preferredTimeRanges ?? [],
      note: dto.note,
      order: nextOrder,
      status: 'waiting',
    });
    return entry.save();
  }

  async findAll(businessId: Types.ObjectId): Promise<WaitlistDocument[]> {
    return this.waitlistModel
      .find({ business: businessId })
      .populate('customer', 'name mobile_number email')
      .populate('service', 'name price durationMins')
      .populate({
        path: 'provider',
        select: 'providerDisplayName user',
        populate: { path: 'user', select: 'name email' },
      })
      .sort({ order: 1, createdAt: 1 })
      .exec();
  }

  async findOne(
    id: string,
    businessId: Types.ObjectId,
  ): Promise<WaitlistDocument> {
    const entry = await this.waitlistModel
      .findOne({ _id: id, business: businessId })
      .populate('customer', 'name mobile_number email')
      .populate('service', 'name price durationMins')
      .populate({
        path: 'provider',
        select: 'providerDisplayName user',
        populate: { path: 'user', select: 'name email' },
      })
      .exec();
    if (!entry) {
      throw new NotFoundException(
        `Waitlist entry with ID ${id} not found for this business.`,
      );
    }
    return entry;
  }

  async updateStatus(
    id: string,
    businessId: Types.ObjectId,
    dto: UpdateWaitlistStatusDto,
  ): Promise<WaitlistDocument> {
    const entry = await this.waitlistModel
      .findOneAndUpdate(
        { _id: id, business: businessId },
        { status: dto.status },
        { new: true },
      )
      .populate('customer', 'name mobile_number email')
      .populate('service', 'name price durationMins')
      .populate({
        path: 'provider',
        select: 'providerDisplayName user',
        populate: { path: 'user', select: 'name email' },
      })
      .exec();
    if (!entry) {
      throw new NotFoundException(
        `Waitlist entry with ID ${id} not found for this business.`,
      );
    }
    return entry;
  }

  /**
   * Change the order/position of a waitlist entry. Reorders the list so that
   * this entry is at the given position (0-based); other entries are shifted.
   */
  async changeOrder(
    id: string,
    businessId: Types.ObjectId,
    dto: ChangeWaitlistOrderDto,
  ): Promise<WaitlistDocument> {
    const entry = await this.findOne(id, businessId);
    const targetOrder = dto.order;

    const all = await this.waitlistModel
      .find({ business: businessId })
      .sort({ order: 1, createdAt: 1 })
      .exec();

    const others = all.filter((e) => e._id.toString() !== entry._id.toString());
    const newOrdered = [
      ...others.slice(0, targetOrder),
      entry,
      ...others.slice(targetOrder),
    ];

    await Promise.all(
      newOrdered.map((e, index) =>
        this.waitlistModel.updateOne({ _id: e._id }, { order: index }).exec(),
      ),
    );

    const updated = await this.waitlistModel
      .findById(entry._id)
      .populate('customer', 'name mobile_number email')
      .populate('service', 'name price durationMins')
      .populate({
        path: 'provider',
        select: 'providerDisplayName user',
        populate: { path: 'user', select: 'name email' },
      })
      .exec();
    return updated as WaitlistDocument;
  }
}

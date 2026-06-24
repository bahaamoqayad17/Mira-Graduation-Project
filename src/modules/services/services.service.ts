import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Service, ServiceDocument } from './schemas/service.schema';
import { Booking, BookingDocument } from '../bookings/schemas/booking.schema';
import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';
import {
  Category,
  CategoryDocument,
} from '../categories/schemas/category.schema';
import { ServicesByCategoryResponseDto } from './dto/services-by-category-response.dto';

@Injectable()
export class ServicesService {
  constructor(
    @InjectModel(Service.name) private serviceModel: Model<ServiceDocument>,
    @InjectModel(Booking.name) private bookingModel: Model<BookingDocument>,
    @InjectModel(Category.name) private categoryModel: Model<CategoryDocument>,
  ) {}

  private async validateCategory(
    categoryId: string,
    businessId: Types.ObjectId,
  ): Promise<void> {
    const category = await this.categoryModel
      .findOne({ _id: categoryId, business: businessId })
      .select('_id')
      .lean()
      .exec();

    if (!category) {
      throw new BadRequestException('Invalid category for this business');
    }
  }

  async create(
    createServiceDto: CreateServiceDto,
    businessId: Types.ObjectId,
  ): Promise<ServiceDocument> {
    await this.validateCategory(createServiceDto.category, businessId);

    const service = new this.serviceModel({
      ...createServiceDto,
      business: businessId,
    });
    const saved = await service.save();
    return this.serviceModel
      .findById(saved._id)
      .populate('business', 'name')
      .populate('category', 'name description')
      .orFail()
      .exec();
  }

  async findAll(
    businessId: Types.ObjectId,
  ): Promise<ServicesByCategoryResponseDto[]> {
    if (!businessId) {
      throw new BadRequestException('Business ID is required');
    }

    const categories = await this.categoryModel
      .find({ business: businessId })
      .sort({ name: 1 })
      .lean()
      .exec();

    const categoryIds = new Set(categories.map((c) => c._id.toString()));

    const services = await this.serviceModel
      .find({ business: businessId })
      .populate('business', 'name')
      .populate('category', 'name description')
      .exec();

    const serviceIds = services.map((service) => service._id);
    const bookingCounts = serviceIds.length
      ? await this.bookingModel
          .aggregate<{ _id: Types.ObjectId; count: number }>([
            {
              $match: {
                business: businessId,
                service: { $in: serviceIds },
              },
            },
            {
              $group: {
                _id: '$service',
                count: { $sum: 1 },
              },
            },
          ])
          .exec()
      : [];

    const bookingCountMap = new Map<string, number>(
      bookingCounts.map((row) => [row._id.toString(), row.count]),
    );

    const groupedServices = new Map<string, any[]>();

    for (const service of services) {
      const serviceObj = {
        ...service.toObject(),
        bookingsCount: bookingCountMap.get(service._id.toString()) || 0,
      };

      const serviceCategoryId = service.category?.toString();
      const key =
        serviceCategoryId && categoryIds.has(serviceCategoryId)
          ? serviceCategoryId
          : 'uncategorized';

      const current = groupedServices.get(key) || [];
      current.push(serviceObj);
      groupedServices.set(key, current);
    }

    const groupedResponse: ServicesByCategoryResponseDto[] = categories.map(
      (category) => ({
        _id: category._id.toString(),
        name: category.name,
        description: category.description,
        services: groupedServices.get(category._id.toString()) || [],
      }),
    );

    const uncategorizedServices = groupedServices.get('uncategorized') || [];
    if (uncategorizedServices.length > 0) {
      groupedResponse.push({
        _id: 'uncategorized',
        name: 'Uncategorized',
        description: 'Services without a category',
        services: uncategorizedServices,
      });
    }

    return groupedResponse;
  }

  async findOne(
    id: string,
    businessId: Types.ObjectId,
  ): Promise<ServiceDocument> {
    const service = await this.serviceModel
      .findOne({ _id: id, business: businessId })
      .populate('business', 'name')
      .populate('category', 'name description')
      .exec();
    if (!service) {
      throw new NotFoundException(`Service with ID ${id} not found`);
    }
    return service;
  }

  async update(
    id: string,
    updateServiceDto: UpdateServiceDto,
    businessId: Types.ObjectId,
  ): Promise<ServiceDocument> {
    if (updateServiceDto.category) {
      await this.validateCategory(updateServiceDto.category, businessId);
    }

    const service = await this.serviceModel
      .findOneAndUpdate({ _id: id, business: businessId }, updateServiceDto, {
        new: true,
      })
      .populate('business', 'name')
      .populate('category', 'name description')
      .exec();
    if (!service) {
      throw new NotFoundException(`Service with ID ${id} not found`);
    }
    return service;
  }

  async toggle(
    id: string,
    businessId: Types.ObjectId,
  ): Promise<ServiceDocument> {
    const service = await this.serviceModel
      .findOne({ _id: id, business: businessId })
      .exec();
    if (!service) {
      throw new NotFoundException(`Service with ID ${id} not found`);
    }

    service.isActive = !service.isActive;
    return service.save();
  }

  async remove(id: string, businessId: Types.ObjectId): Promise<void> {
    const result = await this.serviceModel
      .findOneAndDelete({ _id: id, business: businessId })
      .exec();
    if (!result) {
      throw new NotFoundException(`Service with ID ${id} not found`);
    }
  }
}

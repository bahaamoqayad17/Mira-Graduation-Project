import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { Category, CategoryDocument } from './schemas/category.schema';
import { Service, ServiceDocument } from '../services/schemas/service.schema';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectModel(Category.name) private categoryModel: Model<CategoryDocument>,
    @InjectModel(Service.name) private serviceModel: Model<ServiceDocument>,
  ) {}

  async create(
    createCategoryDto: CreateCategoryDto,
    businessId: Types.ObjectId,
  ): Promise<CategoryDocument> {
    const category = new this.categoryModel({
      ...createCategoryDto,
      business: businessId,
    });

    try {
      return await category.save();
    } catch (error) {
      const maybeMongo = error as { code?: number };
      if (maybeMongo?.code === 11000) {
        throw new BadRequestException('Category name already exists');
      }
      throw error;
    }
  }

  async findAll(businessId: Types.ObjectId): Promise<CategoryDocument[]> {
    if (!businessId) {
      throw new BadRequestException('Business ID is required');
    }

    return this.categoryModel
      .find({ business: businessId })
      .sort({ name: 1 })
      .exec();
  }

  async findOne(
    id: string,
    businessId: Types.ObjectId,
  ): Promise<CategoryDocument> {
    const category = await this.categoryModel
      .findOne({ _id: id, business: businessId })
      .exec();

    if (!category) {
      throw new NotFoundException(`Category with ID ${id} not found`);
    }

    return category;
  }

  async update(
    id: string,
    updateCategoryDto: UpdateCategoryDto,
    businessId: Types.ObjectId,
  ): Promise<CategoryDocument> {
    try {
      const category = await this.categoryModel
        .findOneAndUpdate(
          { _id: id, business: businessId },
          updateCategoryDto,
          { new: true },
        )
        .exec();

      if (!category) {
        throw new NotFoundException(`Category with ID ${id} not found`);
      }

      return category;
    } catch (error) {
      const maybeMongo = error as { code?: number };
      if (maybeMongo?.code === 11000) {
        throw new BadRequestException('Category name already exists');
      }
      throw error;
    }
  }

  async remove(id: string, businessId: Types.ObjectId): Promise<void> {
    const inUse = await this.serviceModel
      .exists({ business: businessId, category: new Types.ObjectId(id) })
      .exec();

    if (inUse) {
      throw new BadRequestException(
        'Category has linked services. Move or delete services first.',
      );
    }

    const deleted = await this.categoryModel
      .findOneAndDelete({ _id: id, business: businessId })
      .exec();

    if (!deleted) {
      throw new NotFoundException(`Category with ID ${id} not found`);
    }
  }
}

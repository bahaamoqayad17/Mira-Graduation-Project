import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  Business,
  BusinessDocument,
} from 'src/modules/businesses/schemas/business.schema';
import {
  Service,
  ServiceDocument,
} from 'src/modules/services/schemas/service.schema';
import {
  Category,
  CategoryDocument,
} from 'src/modules/categories/schemas/category.schema';
import {
  Customer,
  CustomerDocument,
} from 'src/modules/customers/schemas/customer.schema';
import {
  Booking,
  BookingDocument,
} from 'src/modules/bookings/schemas/booking.schema';
import {
  Member,
  MemberDocument,
} from 'src/modules/users/schemas/member.schema';
import {
  SquareApiClient,
  SquareCatalogItem,
  SquareTokenContext,
} from './square-api.client';

import { ContextService } from 'src/modules/ai/context/context.service';

@Injectable()
export class SquareSyncService {
  private readonly logger = new Logger(SquareSyncService.name);

  constructor(
    @InjectModel(Business.name) private businessModel: Model<BusinessDocument>,
    @InjectModel(Service.name) private serviceModel: Model<ServiceDocument>,
    @InjectModel(Category.name) private categoryModel: Model<CategoryDocument>,
    @InjectModel(Customer.name) private customerModel: Model<CustomerDocument>,
    @InjectModel(Booking.name) private bookingModel: Model<BookingDocument>,
    @InjectModel(Member.name) private memberModel: Model<MemberDocument>,
    private readonly squareApiClient: SquareApiClient,
    private readonly contextService: ContextService,
  ) {}

  /**
   * Get business by ID and build Square token context
   */
  private async getBusinessContext(businessId: Types.ObjectId): Promise<{
    business: BusinessDocument;
    context: SquareTokenContext;
  } | null> {
    const business = await this.businessModel.findById(businessId).exec();
    if (!business) {
      this.logger.warn(`Business ${businessId} not found`);
      return null;
    }

    const context = this.squareApiClient.buildContextFromBusiness(business);
    if (!context) {
      this.logger.warn(`Business ${businessId} missing Square credentials`);
      return null;
    }

    return { business, context };
  }

  /**
   * Sync services from Square Catalog to local database
   */
  async syncServices(
    businessId: Types.ObjectId,
  ): Promise<{ synced: number; errors: number }> {
    this.logger.log(
      `Starting service sync for business ${businessId.toString()}`,
    );

    const ctx = await this.getBusinessContext(businessId);
    if (!ctx) return { synced: 0, errors: 0 };

    const { business, context } = ctx;

    let synced = 0;
    let errors = 0;
    let cursor: string | undefined;
    const categoryIdCache = new Map<string, Types.ObjectId>();

    do {
      const response = await this.squareApiClient.listCatalog(
        context,
        ['ITEM'],
        cursor,
        {
          includeRelatedObjects: true,
          productType: 'APPOINTMENTS_SERVICE',
          limit: 100,
        },
      );

      if (response.errors) {
        this.logger.error('Failed to fetch catalog', response.errors);
        errors++;
        break;
      }

      const items = response.data?.objects ?? [];
      const relatedObjects = response.data?.related_objects ?? [];
      const categoryMap = this.buildSquareCategoryMap([
        ...items,
        ...relatedObjects,
      ]);

      for (const item of items) {
        try {
          // Basic guards
          if (item.type !== 'ITEM' || !item.item_data || item.is_deleted) {
            continue;
          }

          // Filter only variations that have BOTH time and price
          const validVariations = (item.item_data.variations ?? []).filter(
            (v) => {
              const d = v.item_variation_data;
              return (
                d &&
                typeof d.service_duration === 'number' &&
                d.service_duration > 0 &&
                typeof d.price_money?.amount === 'number' &&
                d.price_money.amount > 0
              );
            },
          );

          // No valid variation → skip entire service
          if (validVariations.length === 0) {
            this.logger.warn(
              `Skipping service "${item.item_data.name}" — missing price or duration`,
            );
            continue;
          }

          // Pick ONE canonical variation (cheapest = safest)
          const chosenVariation = validVariations.sort((a, b) => {
            const priceA = a.item_variation_data!.price_money!.amount;
            const priceB = b.item_variation_data!.price_money!.amount;
            return priceA - priceB;
          })[0];

          const variationData = chosenVariation.item_variation_data!;
          const squareCategoryId = this.pickSquareCategoryIdForItem(
            item,
            categoryMap,
          );
          const localCategoryId = await this.resolveLocalCategoryId(
            business._id,
            squareCategoryId,
            categoryMap,
            categoryIdCache,
          );

          const serviceSetData: Record<string, unknown> = {
            business: business._id,

            // Display
            name: item.item_data.name,
            description: item.item_data.description ?? '',

            // Canonical pricing (single price)
            price: variationData.price_money!.amount / 100,
            currency: variationData.price_money!.currency ?? 'USD',
            durationMins: Math.round(variationData.service_duration! / 60000),

            // Square linkage
            provider: 'square',
            squareCatalogItemId: item.id, // ITEM id
            squareServiceId: chosenVariation.id, // VARIATION id (used for booking)
            squareVariationName: variationData.name,
            squareServiceVersion: item.version,

            // Metadata
            isActive: true,
            lastSyncedAt: new Date(),
          };

          if (localCategoryId) {
            serviceSetData.category = localCategoryId;
          }

          const serviceUpdatePayload: {
            $set: Record<string, unknown>;
            $unset?: Record<string, number>;
          } = {
            $set: serviceSetData,
          };

          if (!localCategoryId) {
            serviceUpdatePayload.$unset = { category: 1 };
          }

          await this.serviceModel.findOneAndUpdate(
            {
              business: business._id,
              squareCatalogItemId: item.id,
            },
            serviceUpdatePayload,
            { upsert: true, new: true },
          );

          synced++;
        } catch (error) {
          this.logger.error(
            `Failed to sync service "${item.item_data?.name}"`,
            error,
          );
          errors++;
        }
      }

      cursor = response.cursor;
    } while (cursor);

    this.logger.log(
      `Service sync completed for business ${businessId.toString()}: synced=${synced}, errors=${errors}`,
    );

    // Invalidate cache so AI sees updated services immediately
    this.contextService.clearCache(businessId);

    return { synced, errors };
  }

  private buildSquareCategoryMap(
    objects: SquareCatalogItem[],
  ): Map<string, { name: string; type?: string }> {
    const categoryMap = new Map<string, { name: string; type?: string }>();

    for (const object of objects) {
      if (object.type !== 'CATEGORY' || object.is_deleted) {
        continue;
      }

      const categoryId = object.id?.trim();
      const categoryName = object.category_data?.name?.trim();
      if (!categoryId || !categoryName) {
        continue;
      }

      categoryMap.set(categoryId, {
        name: categoryName,
        type: object.category_data?.category_type,
      });
    }

    return categoryMap;
  }

  private pickSquareCategoryIdForItem(
    item: SquareCatalogItem,
    categoryMap: Map<string, { name: string; type?: string }>,
  ): string | undefined {
    const categoryRefs = (item.item_data?.categories ?? [])
      .map((ref) => ref.id?.trim())
      .filter((id): id is string => Boolean(id));

    if (categoryRefs.length > 0) {
      const regularCategoryId = categoryRefs.find(
        (id) => categoryMap.get(id)?.type === 'REGULAR_CATEGORY',
      );
      if (regularCategoryId) {
        return regularCategoryId;
      }

      const firstKnownCategoryId = categoryRefs.find((id) =>
        categoryMap.has(id),
      );
      if (firstKnownCategoryId) {
        return firstKnownCategoryId;
      }

      return categoryRefs[0];
    }

    const legacyCategoryId = item.item_data?.category_id?.trim();
    return legacyCategoryId || undefined;
  }

  private async resolveLocalCategoryId(
    businessId: Types.ObjectId,
    squareCategoryId: string | undefined,
    categoryMap: Map<string, { name: string; type?: string }>,
    categoryIdCache: Map<string, Types.ObjectId>,
  ): Promise<Types.ObjectId | undefined> {
    if (!squareCategoryId) {
      return undefined;
    }

    const cached = categoryIdCache.get(squareCategoryId);
    if (cached) {
      return cached;
    }

    const squareCategory = categoryMap.get(squareCategoryId);
    const categoryName = squareCategory?.name?.trim();
    if (!categoryName) {
      return undefined;
    }

    const now = new Date();
    const setData: Record<string, unknown> = {
      name: categoryName,
      squareCategoryType: squareCategory?.type,
      lastSyncedAt: now,
    };

    let localCategory: { _id: Types.ObjectId } | null = null;

    try {
      localCategory = await this.categoryModel
        .findOneAndUpdate(
          { business: businessId, squareCategoryId },
          {
            $set: setData,
            $setOnInsert: {
              business: businessId,
              squareCategoryId,
            },
          },
          { upsert: true, new: true },
        )
        .select('_id')
        .exec();
    } catch (error) {
      const maybeMongo = error as { code?: number };
      if (maybeMongo?.code !== 11000) {
        throw error;
      }

      // If a category with the same name already exists locally, link it to the Square category.
      localCategory = await this.categoryModel
        .findOneAndUpdate(
          { business: businessId, name: categoryName },
          {
            $set: {
              squareCategoryId,
              squareCategoryType: squareCategory?.type,
              lastSyncedAt: now,
            },
          },
          { new: true },
        )
        .select('_id')
        .exec();
    }

    if (!localCategory) {
      return undefined;
    }

    categoryIdCache.set(squareCategoryId, localCategory._id);
    return localCategory._id;
  }

  /**
   * Sync customers from Square to local database
   */
  async syncCustomers(
    businessId: Types.ObjectId,
  ): Promise<{ synced: number; errors: number }> {
    this.logger.log(`Starting customer sync for business ${businessId}`);

    const ctx = await this.getBusinessContext(businessId);
    if (!ctx) return { synced: 0, errors: 0 };

    const { business, context } = ctx;
    let synced = 0;
    let errors = 0;
    let cursor: string | undefined;

    do {
      const response = await this.squareApiClient.listCustomers(
        context,
        cursor,
        100,
      );

      if (response.errors) {
        this.logger.error('Failed to fetch customers', response.errors);
        errors++;
        break;
      }

      const customers = response.data?.customers || [];

      for (const squareCustomer of customers) {
        try {
          const name =
            [squareCustomer.given_name, squareCustomer.family_name]
              .filter(Boolean)
              .join(' ') || 'Unknown';

          const customerData = {
            business: business._id,
            name,
            mobile_number: squareCustomer.phone_number || '',
            email: squareCustomer.email_address,
            squareCustomerId: squareCustomer.id,
            lastSyncedAt: new Date(),
          };

          // Only upsert if we have a phone number (required field)
          if (customerData.mobile_number) {
            await this.customerModel.findOneAndUpdate(
              { business: business._id, squareCustomerId: squareCustomer.id },
              { $set: customerData },
              { upsert: true, new: true },
            );
            synced++;
          }
        } catch (error) {
          console.log(`Failed to sync customer ${squareCustomer.id}`, error);

          this.logger.error(
            `Failed to sync customer ${squareCustomer.id}`,
            error,
          );
          errors++;
        }
      }

      cursor = response.cursor;
    } while (cursor);

    this.logger.log(
      `Customer sync completed for business ${businessId}: synced=${synced}, errors=${errors}`,
    );

    // Invalidate context cache so the AI sees the new customers immediately
    this.contextService.clearCache(businessId);

    return { synced, errors };
  }

  /**
   * Sync a single customer from Square
   */
  async syncSingleCustomer(
    businessId: Types.ObjectId,
    squareCustomerId: string,
  ): Promise<boolean> {
    const ctx = await this.getBusinessContext(businessId);
    if (!ctx) return false;

    const { business, context } = ctx;
    const response = await this.squareApiClient.getCustomer(
      context,
      squareCustomerId,
    );

    if (response.errors || !response.data?.customer) {
      this.logger.error(
        `Failed to fetch customer ${squareCustomerId}`,
        response.errors,
      );
      return false;
    }

    const squareCustomer = response.data.customer;
    const name =
      [squareCustomer.given_name, squareCustomer.family_name]
        .filter(Boolean)
        .join(' ') || 'Unknown';

    const customerData = {
      business: business._id,
      name,
      mobile_number: squareCustomer.phone_number || '',
      email: squareCustomer.email_address,
      squareCustomerId: squareCustomer.id,
      lastSyncedAt: new Date(),
    };

    if (customerData.mobile_number) {
      await this.customerModel.findOneAndUpdate(
        { business: business._id, squareCustomerId: squareCustomer.id },
        { $set: customerData },
        { upsert: true, new: true },
      );
      return true;
    }

    return false;
  }

  /**
   * Mark a customer as deleted (soft delete)
   */
  async markCustomerDeleted(
    businessId: Types.ObjectId,
    squareCustomerId: string,
  ): Promise<boolean> {
    const result = await this.customerModel.updateOne(
      { business: businessId, squareCustomerId },
      { $set: { lastSyncedAt: new Date() } }, // Could add a 'deleted' flag if needed
    );
    return result.modifiedCount > 0;
  }

  /**
   * Sync bookings from Square to local database
   */
  async syncBookings(
    businessId: Types.ObjectId,
    since?: Date,
  ): Promise<{ synced: number; errors: number }> {
    this.logger.log(`Starting booking sync for business ${businessId}`);

    const ctx = await this.getBusinessContext(businessId);
    if (!ctx) return { synced: 0, errors: 0 };

    const { business, context } = ctx;
    let synced = 0;
    let errors = 0;
    let cursor: string | undefined;

    const filters: Record<string, unknown> = {
      locationId: context.locationId,
    };
    if (since) {
      filters.startAtMin = since.toISOString();
    }

    do {
      const response = await this.squareApiClient.listBookings(context, {
        ...filters,
        cursor,
        limit: 100,
      } as any);

      if (response.errors) {
        this.logger.error('Failed to fetch bookings', response.errors);
        errors++;
        break;
      }

      const bookings = response.data?.bookings || [];

      for (const squareBooking of bookings) {
        try {
          // Find matching local customer by squareCustomerId
          const customer = squareBooking.customer_id
            ? await this.customerModel.findOne({
                business: business._id,
                squareCustomerId: squareBooking.customer_id,
              })
            : null;

          // Find matching service by squareServiceId
          const firstSegment = squareBooking.appointment_segments?.[0];
          const service = firstSegment
            ? await this.serviceModel.findOne({
                business: business._id,
                squareServiceId: firstSegment.service_variation_id,
              })
            : null;

          // Find matching provider by squareTeamMemberId
          const provider = firstSegment
            ? await this.memberModel.findOne({
                business: business._id,
                squareTeamMemberId: firstSegment.team_member_id,
              })
            : null;

          // Skip if we can't map required references
          if (!customer || !service) {
            this.logger.log(
              `Skipping booking ${squareBooking.id}: missing customer or service mapping`,
            );
            continue;
          }

          const startAt = new Date(squareBooking.start_at);
          const durationMins = firstSegment?.duration_minutes || 0;
          const endAt = new Date(startAt.getTime() + durationMins * 60000);

          const bookingData = {
            business: business._id,
            customer: customer._id,
            service: service._id,
            provider: provider?.user || business.owner, // Fallback to business owner
            startAt,
            endAt,
            durationMins,
            status: this.mapSquareBookingStatus(squareBooking.status),
            source: 'square' as const,
            notes: squareBooking.customer_note,
            amount: service.price,
            currency: service.currency,
            squareBookingId: squareBooking.id,
            syncStatus: 'in_sync' as const,
            lastSyncedAt: new Date(),
          };

          await this.bookingModel.findOneAndUpdate(
            { business: business._id, squareBookingId: squareBooking.id },
            { $set: bookingData },
            { upsert: true, new: true },
          );

          synced++;
        } catch (error) {
          this.logger.error(
            `Failed to sync booking ${squareBooking.id}`,
            error,
          );
          errors++;
        }
      }

      cursor = response.cursor;
    } while (cursor);

    this.logger.log(
      `Booking sync completed for business ${businessId}: synced=${synced}, errors=${errors}`,
    );
    return { synced, errors };
  }

  /**
   * Sync a single booking from Square
   */
  async syncSingleBooking(
    businessId: Types.ObjectId,
    squareBookingId: string,
  ): Promise<boolean> {
    const ctx = await this.getBusinessContext(businessId);
    if (!ctx) return false;

    const { business, context } = ctx;
    const response = await this.squareApiClient.getBooking(
      context,
      squareBookingId,
    );

    if (response.errors || !response.data?.booking) {
      this.logger.error(
        `Failed to fetch booking ${squareBookingId}`,
        response.errors,
      );
      return false;
    }

    const squareBooking = response.data.booking;

    // Find matching local customer
    const customer = squareBooking.customer_id
      ? await this.customerModel.findOne({
          business: business._id,
          squareCustomerId: squareBooking.customer_id,
        })
      : null;

    // Find matching service
    const firstSegment = squareBooking.appointment_segments?.[0];
    const service = firstSegment
      ? await this.serviceModel.findOne({
          business: business._id,
          squareServiceId: firstSegment.service_variation_id,
        })
      : null;

    if (!customer || !service) {
      this.logger.log(
        `Cannot sync booking ${squareBookingId}: missing customer or service mapping`,
      );
      return false;
    }

    const startAt = new Date(squareBooking.start_at);
    const durationMins = firstSegment?.duration_minutes || 0;
    const endAt = new Date(startAt.getTime() + durationMins * 60000);

    const bookingData = {
      business: business._id,
      customer: customer._id,
      service: service._id,
      provider: business.owner,
      startAt,
      endAt,
      durationMins,
      status: this.mapSquareBookingStatus(squareBooking.status),
      source: 'square',
      notes: squareBooking.customer_note,
      amount: service.price,
      currency: service.currency,
      squareBookingId: squareBooking.id,
      syncStatus: 'in_sync',
      lastSyncedAt: new Date(),
    };

    await this.bookingModel.findOneAndUpdate(
      { business: business._id, squareBookingId: squareBooking.id },
      { $set: bookingData },
      { upsert: true, new: true },
    );

    return true;
  }

  /**
   * Map Square booking status to local status
   */
  private mapSquareBookingStatus(squareStatus: string): string {
    const statusMap: Record<string, string> = {
      PENDING: 'pending',
      ACCEPTED: 'confirmed',
      DECLINED: 'cancelled',
      CANCELLED_BY_SELLER: 'cancelled',
      CANCELLED_BY_CUSTOMER: 'cancelled',
      NO_SHOW: 'no_show',
    };
    return statusMap[squareStatus] || 'pending';
  }

  /**
   * Sync team members from Square
   */
  // async syncTeamMembers(
  //   businessId: Types.ObjectId,
  // ): Promise<{ synced: number; errors: number }> {
  //   const ctx = await this.getBusinessContext(businessId);
  //   if (!ctx) return { synced: 0, errors: 0 };

  //   const { context } = ctx;
  //   let synced = 0;
  //   let errors = 0;

  //   const response = await this.squareApiClient.searchTeamMembers(
  //     context,
  //     [context.locationId],
  //     'ACTIVE',
  //   );

  //   if (response.errors) {
  //     this.logger.error('Failed to fetch team members', response.errors);
  //     return { synced: 0, errors: 1 };
  //   }

  //   for (const teamMember of response.data?.teamMembers || []) {
  //     try {
  //       // Update member with Square team member ID
  //       await this.memberModel.findOneAndUpdate(
  //         { business: businessId },
  //         { $set: { squareTeamMemberId: teamMember.id } },
  //       );
  //       synced++;
  //     } catch (error) {
  //       this.logger.error(`Failed to sync team member ${teamMember.id}`, error);
  //       errors++;
  //     }
  //   }

  //   return { synced, errors };
  // }
}

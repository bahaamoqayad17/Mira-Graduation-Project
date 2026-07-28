import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Booking, BookingDocument } from '../bookings/schemas/booking.schema';
import { Service, ServiceDocument } from '../services/schemas/service.schema';
import { Member, MemberDocument } from '../users/schemas/member.schema';

@Injectable()
export class ProviderServicesService {
  constructor(
    @InjectModel(Service.name)
    private readonly serviceModel: Model<ServiceDocument>,
    @InjectModel(Booking.name)
    private readonly bookingModel: Model<BookingDocument>,
    @InjectModel(Member.name)
    private readonly memberModel: Model<MemberDocument>,
  ) {}

  async getServicesPage(
    businessId: Types.ObjectId,
    member: MemberDocument,
  ): Promise<{
    assignedServices: Array<{
      serviceId: string;
      name: string;
      price: number;
      durationMins: number;
      currency: string;
    }>;
    allBusinessServices: Array<{
      serviceId: string;
      name: string;
      price: number;
      durationMins: number;
      currency: string;
      isAssigned: boolean;
    }>;
    stats: {
      topServiceDemand: {
        serviceId: string | null;
        name: string | null;
        bookingCount: number;
      } | null;
      highestTicketService: {
        serviceId: string | null;
        name: string | null;
        price: number;
      } | null;
    };
  }> {
    const businessServices = await this.serviceModel
      .find({ business: businessId, isActive: true })
      .sort({ name: 1 })
      .lean()
      .exec();

    const assignedIds = new Set(
      (member.serviceIds ?? []).map((serviceId) => String(serviceId)),
    );
    const unrestricted = assignedIds.size === 0;

    const assignedServices = businessServices
      .filter((service) => unrestricted || assignedIds.has(String(service._id)))
      .map((service) => this.mapService(service));

    const demandRows = await this.bookingModel
      .aggregate<{ _id: Types.ObjectId; bookingCount: number }>([
        {
          $match: {
            business: businessId,
            provider: member._id,
            status: { $nin: ['cancelled', 'no_show'] },
          },
        },
        {
          $group: {
            _id: '$service',
            bookingCount: { $sum: 1 },
          },
        },
        { $sort: { bookingCount: -1, _id: 1 } },
        { $limit: 1 },
      ])
      .exec();

    const topDemand = demandRows[0];
    const topDemandService = topDemand
      ? businessServices.find(
          (service) => String(service._id) === String(topDemand._id),
        )
      : null;

    const highestTicket = assignedServices.reduce<{
      serviceId: string | null;
      name: string | null;
      price: number;
    } | null>((current, service) => {
      if (!current || service.price > current.price) {
        return {
          serviceId: service.serviceId,
          name: service.name,
          price: service.price,
        };
      }
      return current;
    }, null);

    return {
      assignedServices,
      allBusinessServices: businessServices.map((service) => ({
        ...this.mapService(service),
        isAssigned: unrestricted || assignedIds.has(String(service._id)),
      })),
      stats: {
        topServiceDemand: topDemand
          ? {
              serviceId: topDemandService?._id
                ? String(topDemandService._id)
                : String(topDemand._id),
              name: topDemandService?.name ?? null,
              bookingCount: Number(topDemand.bookingCount ?? 0),
            }
          : null,
        highestTicketService: highestTicket,
      },
    };
  }

  async updateAssignedServices(
    businessId: Types.ObjectId,
    member: MemberDocument,
    serviceIds: string[],
  ): Promise<{
    updated: boolean;
    serviceIds: string[];
  }> {
    const normalizedIds = Array.from(new Set(serviceIds));
    const services = await this.serviceModel
      .find({
        business: businessId,
        isActive: true,
        _id: { $in: normalizedIds.map((id) => new Types.ObjectId(id)) },
      })
      .select('_id')
      .lean()
      .exec();

    if (services.length !== normalizedIds.length) {
      throw new BadRequestException(
        'One or more selected services do not belong to this business',
      );
    }

    await this.memberModel
      .updateOne(
        { _id: member._id },
        {
          $set: {
            serviceIds: normalizedIds.map((id) => new Types.ObjectId(id)),
          },
        },
      )
      .exec();

    return {
      updated: true,
      serviceIds: normalizedIds,
    };
  }

  private mapService(service: any): {
    serviceId: string;
    name: string;
    price: number;
    durationMins: number;
    currency: string;
  } {
    return {
      serviceId: String(service._id),
      name: service.name ?? 'Service',
      price: Number(service.price ?? 0),
      durationMins: Number(service.durationMins ?? 0),
      currency: service.currency ?? 'USD',
    };
  }
}


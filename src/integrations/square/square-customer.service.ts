import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  Customer,
  CustomerDocument,
} from 'src/modules/customers/schemas/customer.schema';
import {
  Business,
  BusinessDocument,
} from 'src/modules/businesses/schemas/business.schema';
import { SquareApiClient } from './square-api.client';

@Injectable()
export class SquareCustomerService {
  private readonly logger = new Logger(SquareCustomerService.name);

  constructor(
    @InjectModel(Customer.name) private customerModel: Model<CustomerDocument>,
    @InjectModel(Business.name) private businessModel: Model<BusinessDocument>,
    private readonly squareApiClient: SquareApiClient,
  ) {}

  /**
   * Ensure customer exists in Square, creating if necessary
   * Returns the Square customer ID
   */
  async ensureSquareCustomer(
    customerId: Types.ObjectId,
    businessId: Types.ObjectId,
  ): Promise<string | null> {
    // Load customer
    const customer = await this.customerModel
      .findOne({
        _id: customerId,
        business: businessId,
      })
      .exec();

    if (!customer) {
      this.logger.warn(
        `Customer ${customerId.toString()} not found for business ${businessId.toString()}`,
      );
      return null;
    }

    // If customer already has Square ID, return it
    if (customer?.squareCustomerId) {
      this.logger.log(
        `Customer ${customerId.toString()} already has Square ID: ${customer.squareCustomerId}`,
      );
      return customer.squareCustomerId;
    }

    // Load business to get Square credentials
    const business = await this.businessModel.findById(businessId).exec();
    if (!business) {
      this.logger.warn(`Business ${businessId.toString()} not found`);
      return null;
    }

    const context = this.squareApiClient.buildContextFromBusiness(business);
    if (!context) {
      this.logger.warn(
        `Business ${businessId.toString()} missing Square credentials`,
      );
      return null;
    }

    // Try to find existing customer in Square by phone number
    if (customer.mobile_number) {
      const searchResponse = await this.squareApiClient.searchCustomersByPhone(
        context,
        customer.mobile_number,
      );

      if (searchResponse.data?.customers?.length) {
        const squareCustomer = searchResponse.data.customers[0];
        this.logger.log(
          `Found existing Square customer ${squareCustomer.id} for ${customer.mobile_number}`,
        );

        // Update local customer with Square ID
        await this.customerModel.updateOne(
          { _id: customerId },
          {
            $set: {
              squareCustomerId: squareCustomer.id,
              lastSyncedAt: new Date(),
            },
          },
        );

        return squareCustomer.id;
      }
    }

    // Create new customer in Square
    const nameParts = customer.name.split(' ');
    const given_name = nameParts[0] || '';
    const family_name = nameParts.slice(1).join(' ') || '';

    const createResponse = await this.squareApiClient.createCustomer(
      context,
      {
        given_name,
        family_name,
        email_address: customer.email,
        phone_number: customer.mobile_number,
        referenceId: customerId.toString(),
      },
      `create-customer-${customerId.toString()}-${Date.now()}`,
    );

    if (createResponse.errors || !createResponse.data?.customer) {
      this.logger.error(
        `Failed to create Square customer for ${customerId.toString()}`,
        createResponse.errors,
      );
      return null;
    }

    const squareCustomerId = createResponse.data.customer.id;
    this.logger.log(
      `Created Square customer ${squareCustomerId} for local customer ${customerId.toString()}`,
    );

    // Update local customer with Square ID
    await this.customerModel.updateOne(
      { _id: customerId },
      {
        $set: {
          squareCustomerId,
          lastSyncedAt: new Date(),
        },
      },
    );

    return squareCustomerId;
  }

  /**
   * Get Square customer ID for a local customer, without creating
   */
  async getSquareCustomerId(
    customerId: Types.ObjectId,
    businessId: Types.ObjectId,
  ): Promise<string | null> {
    const customer = await this.customerModel
      .findOne({
        _id: customerId,
        business: businessId,
      })
      .exec();

    return customer?.squareCustomerId || null;
  }
}

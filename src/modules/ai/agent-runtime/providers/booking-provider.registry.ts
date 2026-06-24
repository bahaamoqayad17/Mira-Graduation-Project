import { Injectable } from '@nestjs/common';
import type { MiraContext } from '../../context/context.service';
import type { MiraProviderDescriptor } from '../../agents/mira/types/mira-agent.types';
import { NativeBookingProvider } from './native-booking.provider';
import { SquareBookingProvider } from './square-booking.provider';

@Injectable()
export class BookingProviderRegistry {
  constructor(
    private readonly nativeProvider: NativeBookingProvider,
    private readonly squareProvider: SquareBookingProvider,
  ) {}

  getDescriptor(context: MiraContext): MiraProviderDescriptor {
    if (this.squareProvider.supports(context)) {
      return this.squareProvider.describe(context);
    }
    return this.nativeProvider.describe(context);
  }
}

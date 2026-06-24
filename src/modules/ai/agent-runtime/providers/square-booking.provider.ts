import { Injectable } from '@nestjs/common';
import type { MiraContext } from '../../context/context.service';
import type { MiraProviderDescriptor } from '../../agents/mira/types/mira-agent.types';
import type { BookingProvider } from './booking-provider.interface';

@Injectable()
export class SquareBookingProvider implements BookingProvider {
  readonly kind = 'square' as const;

  supports(context: MiraContext): boolean {
    return context.business.calendarProvider === 'square';
  }

  describe(context: MiraContext): MiraProviderDescriptor {
    const square = context.business.integrations?.square;
    return {
      kind: this.kind,
      label: 'Square booking provider',
      supportsRealtimeAvailability: true,
      supportsExternalSync: true,
      supportsPayments: true,
      notes: [
        'Availability and booking execution may be synced with Square.',
        square?.connected
          ? 'Square is connected for this business.'
          : 'Square is configured as the provider, but connection details appear incomplete.',
        'Do not invent Square identifiers or slots; rely on tool results.',
      ],
      metadata: {
        connected: square?.connected === true,
        locationId: square?.locationId,
        merchantId: square?.merchantId,
        environment: square?.environment,
      },
    };
  }
}

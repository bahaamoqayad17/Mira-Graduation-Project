import { Injectable } from '@nestjs/common';
import type { MiraContext } from '../../context/context.service';
import type { MiraProviderDescriptor } from '../../agents/mira/types/mira-agent.types';
import type { BookingProvider } from './booking-provider.interface';

@Injectable()
export class NativeBookingProvider implements BookingProvider {
  readonly kind = 'native' as const;

  supports(context: MiraContext): boolean {
    return context.business.calendarProvider !== 'square';
  }

  describe(context: MiraContext): MiraProviderDescriptor {
    return {
      kind: this.kind,
      label: 'Native booking provider',
      supportsRealtimeAvailability: true,
      supportsExternalSync: false,
      supportsPayments: true,
      notes: [
        'Use local booking and availability services as the source of truth.',
        'Business hours come from the local business-hours configuration.',
        context.aiSettings.askForPaymentBeforeConfirm
          ? 'This business may require payment before confirmation.'
          : 'This business can confirm without forcing payment first.',
      ],
    };
  }
}

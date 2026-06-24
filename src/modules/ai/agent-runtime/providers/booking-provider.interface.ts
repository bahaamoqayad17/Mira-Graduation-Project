import type { MiraContext } from '../../context/context.service';
import type { MiraProviderDescriptor } from '../../agents/mira/types/mira-agent.types';

export interface BookingProvider {
  readonly kind: 'native' | 'square';
  supports(context: MiraContext): boolean;
  describe(context: MiraContext): MiraProviderDescriptor;
}

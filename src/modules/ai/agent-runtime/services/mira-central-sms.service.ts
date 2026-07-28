import { Injectable } from '@nestjs/common';

type MiraCentralFlow =
  | 'guest_marketplace'
  | 'business_setup'
  | 'unknown';

export type MiraCentralSmsReply = {
  flow: MiraCentralFlow;
  response: string;
  responseKey: string;
};

@Injectable()
export class MiraCentralSmsService {
  handleInboundSms(input: { body?: string }): MiraCentralSmsReply {
    const flow = this.detectFlow(input.body);

    switch (flow) {
      case 'guest_marketplace':
        return {
          flow,
          responseKey: 'central.marketplace.discovery.start',
          response:
            "Hi, I'm Mira. I can help you find the right barber or wellness place. Send me your city or area, the service you want, and the day or time you're looking for.",
        };
      case 'business_setup':
        return {
          flow,
          responseKey: 'central.business.setup.start',
          response:
            "Hi, I'm Mira. I can help you explore setting Mira up for your business. Send me your business name, city, and whether you run a barbershop, salon, or wellness business.",
        };
      default:
        return {
          flow,
          responseKey: 'central.gateway.intro',
          response:
            "Hi, I'm Mira. I can help in two ways: finding the right barber or wellness place, or helping you set up Mira for your business. Reply with what you need and I will guide you from there.",
        };
    }
  }

  private detectFlow(body?: string): MiraCentralFlow {
    const normalized = (body ?? '').toLowerCase();
    if (!normalized.trim()) {
      return 'unknown';
    }

    const businessKeywords = [
      'business',
      'shop',
      'barbershop',
      'salon',
      'spa',
      'wellness',
      'owner',
      'setup',
      'set up',
      'demo',
      'pricing',
      'subscription',
      'for my business',
      'for my shop',
      'for our business',
    ];

    if (businessKeywords.some((keyword) => normalized.includes(keyword))) {
      return 'business_setup';
    }

    const guestKeywords = [
      'book',
      'booking',
      'appointment',
      'haircut',
      'barber',
      'beard',
      'fade',
      'spa',
      'massage',
      'facial',
      'nails',
      'find',
      'near me',
      'available',
      'availability',
      'service',
    ];

    if (guestKeywords.some((keyword) => normalized.includes(keyword))) {
      return 'guest_marketplace';
    }

    return 'unknown';
  }
}

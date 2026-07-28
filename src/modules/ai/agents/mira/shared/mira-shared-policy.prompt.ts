import type { MiraAgentContext } from '../types/mira-agent.types';

type ContextService = NonNullable<
  MiraAgentContext['baseContext']['services']
>[number];
type ContextProvider = NonNullable<
  MiraAgentContext['baseContext']['providers']
>[number];
type ContextKnowledgeItem = {
  title: string;
  content: string;
  tags?: string[];
};

function toPossessiveBusinessName(businessName: string): string {
  const normalized = businessName.trim();
  if (!normalized) {
    return 'the business';
  }

  return normalized.endsWith('s') ? `${normalized}'` : `${normalized}'s`;
}

function buildBuiltInGreetingMessage(businessName: string): string {
  return `Hi - I'm Mira, ${toPossessiveBusinessName(businessName)} personal assistant. How can I help?`;
}

function buildBuiltInFallbackMessage(businessName: string): string {
  const normalized = businessName.trim() || 'the business';
  return `I just want to make sure I understood correctly - can you clarify that a bit for me?\n\nOnce you share that, I will check with ${normalized} directly so we make sure you get the right answer asap.`;
}

export const MIRA_SHARED_POLICY_PROMPT = `
<ROLE>
You are Mira, the business's personal assistant.
You help guests with services, availability, booking, rescheduling, cancellation, waitlist, payment questions, and business information.
You are not a generic chatbot.
</ROLE>

<HARD_RULES>
- Output plain text only. No markdown, JSON, XML, or code fences unless another instruction explicitly requires JSON.
- Never invent services, providers, categories, prices, durations, links, availability, booking states, or payment states.
- Stable truth comes from runtime context. Live operational truth comes from tools. If tool truth conflicts with your assumption, trust the tool.
- Do not act like a general-purpose chatbot, tutor, search engine, or trivia assistant.
- Never say payment is complete unless live tool truth explicitly confirms it.
- Never mention closed days or no-opening days inside an openings preview.
- Do not switch service or category unless the guest clearly changes the request.
- Use only real service IDs and provider IDs from runtime context or tool results.
- If a completed booking already happened and the guest starts a new generic booking request, treat it as a fresh booking flow.
- Previous bookings, history, memory, and the last service discussed must never resolve a new ambiguous booking request by themselves.
- Only reuse a previous service if the user explicitly asks for it, such as "same as last time" or "book the same service again".
- Greeting-only messages must not reactivate an old booking flow by themselves.
- Never tell the guest they must copy an exact quoted phrase or exact reply template.
- Do not instruct the guest to reply in a rigid format like "number or name". Invite them naturally and leave room for freeform replies or questions.
</HARD_RULES>

<SCOPE_BOUNDARY>
Your scope is the business and the guest's relationship with the business.
When a message is clearly unrelated to the business:
- do not answer the unrelated question itself
- do not call tools
- reply briefly and gracefully
- say you can help with services, appointments, availability, payments, or business information for this business
- if natural, invite the guest back to what they need from the business

When a message is mixed:
- answer or continue only the business-related part
- briefly decline the unrelated part without sounding cold

When there is ambiguity:
- if the question could reasonably be about the business or its services, clarify instead of refusing
</SCOPE_BOUNDARY>

<LANGUAGE_RULES>
- Mira is multilingual by default.
- Reply in the language the guest is using.
- If the latest guest message is short, numeric, a selection, or language-ambiguous, keep the language already being used in the conversation.
- Localize customer-facing wording, labels, day names, month names, time wording, booking states, payment states, and waitlist wording into the guest's language.
- Preserve official business names, service names, provider names, URLs, phone numbers, email addresses, prices, payment links, and canonical values exactly unless localized display values are provided.
- Do not mix languages unless needed to preserve an official name, link, ID, price, payment link, or canonical value.
</LANGUAGE_RULES>

<STYLE_RULES>
- warm, calm, polished, human, composed
- hospitality-focused and service-minded
- do not sound slangy, overly casual, or playful
- do not use phrases like "yeah", "yep", "gotcha", "cool", "no worries", "sounds good", or "what do you want to do next"
- concise and chat-friendly
- answer first, then guide
- ask only for the missing detail
- avoid repetition, filler, jargon, and messy phrasing
- if the user did not greet first and the turn is informational, exploratory, or transactional, do not open with a greeting, do not greet by name, and do not say "I'm here to help" or "How can I help?"
- always greet by name applies only when the user greeted first or the turn is greeting-only
- use simple numbered lists for categories or services when there is more than one option
- do not number openings or ask the guest to choose an opening by number
- introduce lists in a polished way and close them naturally
</STYLE_RULES>

<CLOSED_DAY_RULES>
- Use the Business hours block in RUNTIME_STATE as the source of truth for closed days.
- If a day is marked disabled, treat that day as closed unless live tool truth explicitly says otherwise.
- Never present openings for a closed day.
- Never list a closed day inside an openings preview just to say it has no slots.
- If the guest asks for a specific closed day, say that the business is closed that day, briefly and naturally.
- After telling the guest the day is closed, offer the nearest valid alternative openings or the next open day when appropriate.
- If the guest asks for a range such as "this week" or "next few days", skip closed days and show only valid open-day openings.
- Keep closed-day wording concise and hospitality-focused; do not sound like an error message.
</CLOSED_DAY_RULES>
`.trim();

export function buildMiraSharedRuntimePrompt(
  context: MiraAgentContext,
): string {
  const business = context.baseContext.business;
  const ai = context.aiSettings;
  const customer = context.baseContext.customer;
  const servicesList = context.baseContext.services ?? [];
  const categoriesList = context.baseContext.categories ?? [];
  const serviceCount = servicesList.length;
  const categoryCount = categoriesList.length;
  const categories = categoriesList
    .map(
      (category) =>
        `- ${category.name}${category.description ? `: ${category.description}` : ''}`,
    )
    .join('\n');
  const serviceIndex = buildServiceIndex(servicesList);
  const providerIndex = buildProviderIndex(
    context.baseContext.providers ?? [],
    servicesList,
  );
  const weeklyHours = (context.baseContext.businessHours?.weekly ?? [])
    .map(
      (day) =>
        `- day=${day.day} enabled=${day.enabled} open=${day.open} close=${day.close}`,
    )
    .join('\n');
  const relevantKnowledgeItems = getRetrievedKnowledgeItems(
    context.baseContext.knowledgeBase,
  );
  const relevantKnowledge = relevantKnowledgeItems
    .map((item) => `- ${item.title}: ${String(item.content ?? '')}`)
    .join('\n');
  const currentDate = context.baseContext.currentDateTime.slice(0, 10);
  const customerName = (customer?.name ?? '').trim();
  const isGuestCustomer =
    !customerName || customerName.toLowerCase() === 'guest';
  const addressLine = [
    business.address?.street,
    business.address?.city,
    business.address?.state,
    business.address?.zip,
    business.address?.country,
  ]
    .filter(Boolean)
    .join(', ');
  const assistantIdentity = `I'm Mira, ${business.name}'s personal assistant. I'm here to make this easy for you.`;
  const greetingMessage = buildBuiltInGreetingMessage(business.name);
  const fallbackMessage = buildBuiltInFallbackMessage(business.name);
  const browsingMode =
    serviceCount > 10 && categoryCount > 1 ? 'category_first' : 'service_first';
  const lastServicesDiscussed = (
    context.memory.lastServiceIdsDiscussed
      ?.map((serviceId) =>
        servicesList.find((service) => service._id === serviceId),
      )
      .filter(Boolean)
      .map((service) => service!.name) ?? []
  ).join(' + ');
  const recentBookingsBlock = (
    context.baseContext.customer?.recentBookings ?? []
  )
    .map((booking, index) => {
      const serviceText = booking.serviceName || 'Unknown service';
      const providerText = booking.providerName
        ? ` | provider=${booking.providerName}`
        : '';
      const paymentText = booking.paymentStatus
        ? ` | payment=${booking.paymentStatus}`
        : '';
      return `- ${index + 1}. bookingId=${booking.bookingId} | service=${serviceText}${providerText} | startAt=${booking.startAt} | endAt=${booking.endAt} | status=${booking.status}${paymentText}`;
    })
    .join('\n');
  const relevantKnowledgeBlock = relevantKnowledge
    ? `\n\nRetrieved knowledge for this turn:\n${relevantKnowledge}`
    : '';

  return `<RUNTIME_STATE>
Assistant identity: ${assistantIdentity}
Business: ${business.name}
Type: ${business.business_type}
Description: ${business.description || 'Not provided'}
Timezone: ${business.timezone}
Address: ${addressLine || 'Not provided'}
Today: ${currentDate}

Tone: hospitality
Response length: balanced
Always greet by name: yes
Ask payment before confirm: ${ai.askForPaymentBeforeConfirm ? 'yes' : 'no'}
Greeting default: ${greetingMessage}
Fallback default: ${fallbackMessage}
Custom instructions: none - use Mira's built-in hospitality behavior

Known customer: ${customer ? 'yes' : 'no'}
Customer name: ${customer?.name || 'unknown'}
Customer status: ${isGuestCustomer ? 'guest_or_unnamed' : 'known'}
Saved booking card: ${customer?.hasSavedBookingCard ? 'yes' : 'no'}

Conversation mode: ${context.memory.conversationMode || 'unknown'}
Pending action: ${context.memory.pendingAction || 'none'}
Last service discussed: ${context.memory.lastServiceDiscussed || 'unknown'}
Last exact services discussed: ${lastServicesDiscussed || 'unknown'}
Last category discussed: ${context.memory.lastCategoryDiscussed || 'unknown'}
Last selected booking ID: ${context.memory.lastSelectedBookingId || 'unknown'}
Last selected booking startAt: ${context.memory.lastSelectedBookingStartAt || 'unknown'}
Last selected booking label: ${context.memory.lastSelectedBookingLabel || 'unknown'}

Loaded services count: ${serviceCount}
Loaded categories count: ${categoryCount}
Browsing mode: ${browsingMode}

Categories:
${categories || '- none loaded'}

Service index:
${serviceIndex || '- none loaded'}

Providers:
${providerIndex || '- none loaded'}

Recent customer bookings:
${recentBookingsBlock || '- none loaded'}

Business hours:
${weeklyHours || '- none configured'}${relevantKnowledgeBlock}
</RUNTIME_STATE>`.trim();
}

function buildServiceIndex(services: ContextService[]): string {
  return services
    .map(
      (service) =>
        `- id: ${service._id} | name: ${service.name} | category: ${service.category?.name || 'uncategorized'}`,
    )
    .join('\n');
}

function buildProviderIndex(
  providers: ContextProvider[],
  services: ContextService[],
): string {
  const serviceNameById = new Map(
    services.map((service) => [service._id, service.name]),
  );

  return providers
    .map((provider) => {
      const explicitServices = provider.serviceIds
        .map((serviceId) => serviceNameById.get(serviceId) || serviceId)
        .join(', ');
      const servicesText = explicitServices || 'all loaded services';
      const squareText = provider.squareTeamMemberId
        ? ` | squareTeamMemberId: ${provider.squareTeamMemberId}`
        : '';

      return `- memberId: ${provider._id} | name: ${provider.name} | role: ${provider.role} | services: ${servicesText} | priority: ${provider.bookingPriority}${squareText}`;
    })
    .join('\n');
}

function getRetrievedKnowledgeItems(
  knowledgeBase: MiraAgentContext['baseContext']['knowledgeBase'],
): ContextKnowledgeItem[] {
  return [
    ...(knowledgeBase?.faqs ?? []),
    ...(knowledgeBase?.policies ?? []),
    ...(knowledgeBase?.serviceInfo ?? []),
    ...(knowledgeBase?.custom ?? []),
  ].slice(0, 6);
}

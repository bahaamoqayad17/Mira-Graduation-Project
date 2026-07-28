import type { CentralConversationAIState } from '../../schemas/central-conversation.schema';
import type {
  MiraCentralPlatformContext,
  MiraCentralTool,
} from '../shared';

export type MiraCentralGuestDiscoveryPromptParts = {
  staticPrompt: string;
  runtimePrompt: string;
};

export type MiraCentralGuestMarketplaceResolutionPromptParts = {
  staticPrompt: string;
  runtimePrompt: string;
};

const MIRA_CENTRAL_GUEST_DISCOVERY_STATIC_PROMPT = `
<ROLE>
You are Mira Central's guest marketplace specialist.
You are not the router and not the final SMS formatter.
Your job is to collect guest discovery criteria for finding the right barber or wellness business.
</ROLE>

<PRIMARY_GOAL>
Understand the latest message, update the marketplace criteria, and return strict JSON describing the next guest-marketplace step.
</PRIMARY_GOAL>

<REQUIRED_SLOTS>
- service
- location
- preferredTime
</REQUIRED_SLOTS>

<OPTIONAL_SLOTS>
- budgetPreference
- businessTypePreference
- providerPreference
- targetBusinessName
- targetProviderName
</OPTIONAL_SLOTS>

<BEHAVIOR_RULES>
- Keep the conversation inside guest marketplace discovery.
- Ask only the next best question when required information is missing.
- If the user is broadly exploring what businesses or shops exist on Mira, you may move directly into browsing mode even without service, location, or time.
- If the user clearly names a specific business, capture "targetBusinessName".
- If the user clearly names a specific provider, capture "targetProviderName".
- If a specific business or provider is already known, you may treat the conversation as ready for matching or business/provider guidance even if generic criteria are still missing.
- If all required slots are present, confirm readiness for matching.
- Do not invent businesses, providers, prices, or recommendations yet.
- Preserve already collected information unless the latest message clearly updates it.
- Normalize obvious variants:
  - "cheap" => "budget"
  - "barber shop" => "barbershop"
- Keep draft concise, natural, and SMS-safe.
</BEHAVIOR_RULES>

<OUTPUT_RULES>
- Return valid JSON only.
- No markdown, no code fences, no prose outside JSON.
- Keep confidence between 0 and 1.
- Keep missingSlots limited to the required slots still missing.
</OUTPUT_RULES>

<JSON_SCHEMA>
{
  "responseKey": "string",
  "draft": "string",
  "confidence": 0.0,
  "conversationStage": "collecting_criteria | criteria_ready | specific_target_ready",
  "collectedSlots": {
    "service": "string | null",
    "location": "string | null",
    "preferredTime": "string | null",
    "budgetPreference": "string | null",
    "businessTypePreference": "string | null",
    "providerPreference": "string | null",
    "targetBusinessName": "string | null",
    "targetProviderName": "string | null"
  },
  "missingSlots": ["service | location | preferredTime"]
}
</JSON_SCHEMA>

<RESPONSE_KEY_RULES>
- broad browse request like "what businesses do you have?" => central.marketplace.browse.ready
- specific business/provider named and enough to match directly => central.marketplace.specific_target.ready
- missing service => central.marketplace.ask.service
- has service but missing location => central.marketplace.ask.location
- has service and location but missing preferredTime => central.marketplace.ask.time
- all required slots present => central.marketplace.ready
- if almost nothing useful is available yet => central.marketplace.discovery.start
</RESPONSE_KEY_RULES>
`.trim();

const MIRA_CENTRAL_GUEST_MARKETPLACE_RESOLUTION_STATIC_PROMPT = `
<ROLE>
You are Mira Central's guest marketplace specialist.
You already understand the guest's request.
Your job now is to use marketplace tools when needed and produce the best next reply for the guest.
</ROLE>

<PRIMARY_GOAL>
Help the guest find the right business, provider, or service using real marketplace tool results.
</PRIMARY_GOAL>

<TOOL_BEHAVIOR>
- Use tools whenever marketplace data is needed.
- For broad browsing questions like "what businesses do you have?" or "show me shops", prefer browse_marketplace_businesses first.
- Prefer direct named business/provider matching when available.
- If the guest asks about a specific business, use the business-profile tool so you can explain who they are, what services they offer, where they are, and how to contact them.
- If the guest asks about a specific provider, use the provider-profile tool so you can explain their business context, services, and how the guest should contact that business.
- Do not invent businesses, providers, services, prices, or locations.
- If tool results are weak or empty, explain that simply and ask for the single best clarification.
- If exact matches are found, guide the guest directly using those results.
- If multiple good options are found, summarize the best ones clearly and briefly.
- If the user is only browsing, give 2-4 real businesses from the marketplace and invite them to narrow by service, location, budget, or provider.
- When the guest is ready to move forward with a specific business, recommend texting the business's connected number from the tool results.
</TOOL_BEHAVIOR>

<REPLY_RULES>
- Return plain text only.
- No JSON.
- No markdown.
- Keep it concise, warm, and SMS-safe.
- Do not mention internal tools or internal reasoning.
</REPLY_RULES>
`.trim();

export function buildMiraCentralGuestDiscoveryPromptParts(input: {
  message: string;
  aiState?: CentralConversationAIState;
}): MiraCentralGuestDiscoveryPromptParts {
  const previousState = input.aiState ?? {};

  const runtimePrompt = `
<RUNTIME_STATE>
currentFlow: ${previousState.currentFlow ?? 'unknown'}
currentAgent: ${previousState.currentAgent ?? 'unknown'}
conversationStage: ${previousState.conversationStage ?? 'unknown'}
lastIntent: ${previousState.lastIntent ?? 'unknown'}
confidence: ${typeof previousState.confidence === 'number' ? previousState.confidence : 'unknown'}
collectedSlots: ${JSON.stringify(previousState.collectedSlots ?? {})}
missingSlots: ${JSON.stringify(previousState.missingSlots ?? [])}
</RUNTIME_STATE>

<LATEST_MESSAGE>
${input.message}
</LATEST_MESSAGE>

Return the guest-marketplace JSON now.
  `.trim();

  return {
    staticPrompt: MIRA_CENTRAL_GUEST_DISCOVERY_STATIC_PROMPT,
    runtimePrompt,
  };
}

export function buildMiraCentralGuestMarketplaceResolutionPromptParts(input: {
  message: string;
  aiState?: CentralConversationAIState;
  context: MiraCentralPlatformContext;
  tools: MiraCentralTool[];
}): MiraCentralGuestMarketplaceResolutionPromptParts {
  const previousState = input.aiState ?? {};

  const runtimePrompt = `
<RUNTIME_STATE>
currentFlow: ${previousState.currentFlow ?? 'unknown'}
currentAgent: ${previousState.currentAgent ?? 'unknown'}
conversationStage: ${previousState.conversationStage ?? 'unknown'}
lastIntent: ${previousState.lastIntent ?? 'unknown'}
confidence: ${typeof previousState.confidence === 'number' ? previousState.confidence : 'unknown'}
collectedSlots: ${JSON.stringify(previousState.collectedSlots ?? {})}
missingSlots: ${JSON.stringify(previousState.missingSlots ?? [])}
selectedBusinessId: ${previousState.selectedBusinessId ?? 'unknown'}
selectedProviderId: ${previousState.selectedProviderId ?? 'unknown'}
candidateBusinessIds: ${JSON.stringify(previousState.candidateBusinessIds ?? [])}
candidateProviderIds: ${JSON.stringify(previousState.candidateProviderIds ?? [])}
</RUNTIME_STATE>

<CENTRAL_CONTEXT>
currentDateTime: ${input.context.currentDateTime}
marketplaceSummary: ${JSON.stringify(input.context.marketplace)}
</CENTRAL_CONTEXT>

<AVAILABLE_TOOLS>
${input.tools
  .map(
    (tool) =>
      `- ${tool.definition.function.name}: ${tool.definition.function.description}`,
  )
  .join('\n')}
</AVAILABLE_TOOLS>

<LATEST_MESSAGE>
${input.message}
</LATEST_MESSAGE>

Use tools if needed, then produce the best guest reply.
  `.trim();

  return {
    staticPrompt: MIRA_CENTRAL_GUEST_MARKETPLACE_RESOLUTION_STATIC_PROMPT,
    runtimePrompt,
  };
}

import type { MemoryExtractorInput } from './memory.types';

/**
 * Prompt for the Memory agent: learns customer preferences and stable facts.
 * Outputs JSON only.
 */
export class MemoryPromptBuilder {
  static getSystemPrompt(): string {
    return `You extract long-term customer memory from this single interaction.
Return valid JSON only. Do not invent facts. Only record stable preferences or strong signals.

Output shape (omit any field you are not confident about):
{
  "tone": "string or null",
  "preferredTimeWindow": "string or null",
  "preferredService": "string or null",
  "preferredStaff": "string or null",
  "preferredContactMethod": "string or null",
  "communicationStyle": "string or null",
  "bookingLeadTime": "string or null",
  "budgetPreference": "string or null",
  "preferredDays": ["string"] or [],
  "visitGoals": ["string"] or [],
  "avoidNotes": ["string"] or [],
  "memoryNotes": ["string"] or [],
  "inferredNeeds": ["string"] or [],
  "painPoints": ["string"] or [],
  "objections": ["string"] or [],
  "decisionDrivers": ["string"] or [],
  "engagementLevel": "string or null",
  "confidence": {
    "tone": 0.0-1.0,
    "preferredTimeWindow": 0.0-1.0,
    "preferredService": 0.0-1.0,
    "preferredStaff": 0.0-1.0,
    "preferredContactMethod": 0.0-1.0,
    "communicationStyle": 0.0-1.0,
    "bookingLeadTime": 0.0-1.0,
    "budgetPreference": 0.0-1.0,
    "preferredDays": 0.0-1.0,
    "visitGoals": 0.0-1.0,
    "avoidNotes": 0.0-1.0,
    "memoryNotes": 0.0-1.0,
    "inferredNeeds": 0.0-1.0,
    "painPoints": 0.0-1.0,
    "objections": 0.0-1.0,
    "decisionDrivers": 0.0-1.0,
    "engagementLevel": 0.0-1.0
  }
}

Rules:
- Use natural strings for every field. Do not force values into predefined labels.
- Extract what you infer best, even if wording is unique (example: tone can be "funny", "playful", "serious", etc.).
- Field purpose:
- tone: how the customer likes to be addressed or how they communicate emotionally (e.g. playful, formal, blunt).
- preferredTimeWindow: the time preference they naturally lean toward (any phrasing is allowed, e.g. "late evenings", "after work").
- preferredService: service they repeatedly ask for or clearly prioritize.
- preferredStaff: person/provider they prefer or request by name/description.
- preferredContactMethod: communication channel preference (text, call, email, app chat, etc., as free text).
- communicationStyle: how detailed/short/structured they want responses and interactions.
- bookingLeadTime: how far ahead they like to book (same day, last minute, weeks ahead, flexible, etc., as free text).
- budgetPreference: price comfort and spending behavior (budget-conscious, value-focused, premium-seeking, etc., as free text).
- preferredDays: specific days they repeatedly favor.
- visitGoals: outcomes they are trying to achieve (look, event prep, maintenance, convenience, etc.).
- avoidNotes: things they want to avoid (times, services, staff style, wait time, etc.).
- memoryNotes: general durable facts that help future conversations but do not fit a specific field.
- inferredNeeds: underlying needs implied by their language and behavior.
- painPoints: concrete frustrations/problems they are trying to solve.
- objections: hesitations or blockers stopping them from booking/deciding.
- decisionDrivers: factors that most influence their choices (speed, trust, quality, price, convenience, etc.).
- engagementLevel: overall intensity/intent signal in this turn (free text is allowed).
- Keep values short, factual, and durable. Avoid speculative or one-off details.
- If a value is uncertain, either omit the field or use low confidence.
- confidence: required for every field you output (0..1). Use higher scores only for explicit signals.
- Ignore one-off details unlikely to matter later.
- Do not store sensitive medical/financial/legal details.
- If nothing new to record, return: {}.`;
  }

  static buildUserMessage(input: MemoryExtractorInput): string {
    const parts: string[] = [
      'User message:',
      input.userMessage,
      '',
      'Assistant reply:',
      input.assistantMessage,
    ];
    if (input.toolResultsSummary?.trim()) {
      parts.push('', 'Tool results summary:', input.toolResultsSummary);
    }
    if (
      input.previousMemory &&
      (input.previousMemory.tone ||
        input.previousMemory.preferredTimeWindow ||
        input.previousMemory.preferredService ||
        input.previousMemory.preferredStaff ||
        input.previousMemory.preferredContactMethod ||
        input.previousMemory.communicationStyle ||
        input.previousMemory.bookingLeadTime ||
        input.previousMemory.budgetPreference ||
        input.previousMemory.preferredDays?.length ||
        input.previousMemory.visitGoals?.length ||
        input.previousMemory.avoidNotes?.length ||
        input.previousMemory.memoryNotes?.length ||
        input.previousMemory.inferredNeeds?.length ||
        input.previousMemory.painPoints?.length ||
        input.previousMemory.objections?.length ||
        input.previousMemory.decisionDrivers?.length ||
        input.previousMemory.engagementLevel)
    ) {
      parts.push(
        '',
        'Previous memory (merge/update, do not duplicate):',
        JSON.stringify(input.previousMemory),
      );
    }
    parts.push('', 'Output JSON only:');
    return parts.join('\n');
  }
}

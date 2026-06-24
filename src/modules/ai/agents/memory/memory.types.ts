export interface MemoryExtractorInput {
  userMessage: string;
  assistantMessage: string;
  toolResultsSummary?: string;
  previousMemory?: ExtractedMemory;
}

export interface MemoryConfidence {
  tone?: number;
  preferredTimeWindow?: number;
  preferredService?: number;
  preferredStaff?: number;
  preferredContactMethod?: number;
  communicationStyle?: number;
  bookingLeadTime?: number;
  budgetPreference?: number;
  preferredDays?: number;
  visitGoals?: number;
  avoidNotes?: number;
  memoryNotes?: number;
  inferredNeeds?: number;
  painPoints?: number;
  objections?: number;
  decisionDrivers?: number;
  engagementLevel?: number;
}

export interface ExtractedMemory {
  tone?: string;
  preferredTimeWindow?: string;
  preferredService?: string;
  preferredStaff?: string;
  preferredContactMethod?: string;
  communicationStyle?: string;
  bookingLeadTime?: string;
  budgetPreference?: string;
  preferredDays?: string[];
  visitGoals?: string[];
  avoidNotes?: string[];
  memoryNotes?: string[];
  inferredNeeds?: string[];
  painPoints?: string[];
  objections?: string[];
  decisionDrivers?: string[];
  engagementLevel?: string;
  confidence?: MemoryConfidence;
}

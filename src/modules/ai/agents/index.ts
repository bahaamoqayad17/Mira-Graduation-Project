/**
 * Agents folder: split by agent.
 *
 * - mira           Main conversational agent and prompt/types.
 * - memory         Extracts and persists customer preferences.
 */

export * from './mira';
export { MemoryAgent } from './memory';
export type { ExtractedMemory, MemoryExtractorInput } from './memory';

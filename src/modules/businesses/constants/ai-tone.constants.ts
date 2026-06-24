/**
 * Supported AI tone values. Must stay in sync with frontend AiTone type.
 */
export type AiTone =
  | 'professional'
  | 'friendly'
  | 'casual'
  | 'custom'
  | 'empathetic'
  | 'confident'
  | 'playful'
  | 'direct'
  | 'persuasive'
  | 'neutral';

export const AI_TONE_VALUES: AiTone[] = [
  'professional',
  'friendly',
  'casual',
  'custom',
  'empathetic',
  'confident',
  'playful',
  'direct',
  'persuasive',
  'neutral',
];

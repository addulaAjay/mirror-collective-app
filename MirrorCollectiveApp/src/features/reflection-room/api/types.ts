/**
 * Reflection Room quiz answer types and the motif shape the entry screens
 * read from JourneyContext.
 *
 * The V1 endpoint contracts (snapshot, recommend, complete, room override,
 * error envelope) were removed with the V1 client; the rr-1.1 contract lives
 * in features/reflection-room/v11/types.ts.
 */

import type { MotifId } from '../types/ids';

// ---------------------------------------------------------------------------
// Quiz answer enums (per backend Q1Answer / Q2Answer / Q3Answer / Q4Answer)
// ---------------------------------------------------------------------------

export const Q1_ANSWERS = [
  'curious',
  'grounded',
  'hopeful',
  'heavy',
  'scattered',
  'numb',
] as const;
export type Q1Answer = (typeof Q1_ANSWERS)[number];

export const Q2_ANSWERS = [
  'clarity',
  'peace',
  'healing',
  'inspiration',
  'stillness',
] as const;
export type Q2Answer = (typeof Q2_ANSWERS)[number];

/** Q3 answers ARE the motif IDs. */
export type Q3Answer = MotifId;

export const Q4_ANSWERS = [
  'soothing',
  'gentle',
  'insight',
  'direct',
  'presence',
] as const;
export type Q4Answer = (typeof Q4_ANSWERS)[number];

export interface QuizAnswers {
  q1: Q1Answer;
  q2: Q2Answer;
  q3: Q3Answer;
  q4: Q4Answer;
}

// ---------------------------------------------------------------------------
// Motif (entry screens)
// ---------------------------------------------------------------------------

export interface MotifPayload {
  motif_id: MotifId;
  motif_name: string;
  icon: string;
  element: string;
  tone_tag: string;
  why_text: string;
  room_skin: string;
  scores: Record<string, number>;
  explanation: string[];
  override_allowed: boolean;
}

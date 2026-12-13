/**
 * Mock-only practices for MockRRClientV11: the first practice of each
 * family's pool, with the catalog wording of handoff V1.1 §11–12. The real
 * recommendation (pools, exclusions, cooldowns, ranking) is the backend's;
 * this only makes local development and QA captures show real content.
 */

import type { LoopFamily, PracticeV11, TrendState } from './types';

const BREATH_4_6: PracticeV11 = {
  id: 'breath_4_6',
  title: 'Try a 2-min reset',
  type: 'breath',
  duration_sec: 90,
  steps: ['Inhale for 4.', 'Exhale for 6.', 'Repeat three more times.'],
};

const BREATH_BOX_4: PracticeV11 = {
  id: 'breath_box_4',
  title: 'Steady your pace',
  type: 'breath',
  duration_sec: 60,
  steps: ['Inhale 4 -- Hold 4', 'Exhale 4 -- Hold 4', 'Repeat twice'],
};

const HEART_HAND_BREATH: PracticeV11 = {
  id: 'heart_hand_breath',
  title: 'Soften the ache',
  type: 'somatic',
  duration_sec: 60,
  steps: [
    'Hand to heart',
    'Inhale 4, exhale 6 ×3',
    "Whisper: 'I allow myself to soften'",
  ],
};

const SPEAK_TRUTH_SENTENCE: PracticeV11 = {
  id: 'speak_truth_sentence',
  title: 'One sentence of truth',
  type: 'expression',
  duration_sec: 60,
  steps: ['Write or whisper one true sentence', 'Let it exist without apology'],
};

const KEY_DOOR_LIST: PracticeV11 = {
  id: 'key_door_list',
  title: 'List the doors you can open',
  type: 'agency',
  duration_sec: 60,
  steps: ['List two small actions that expand options'],
};

const STEP_ACROSS_BRIDGE: PracticeV11 = {
  id: 'step_across_bridge',
  title: 'Take the first step across',
  type: 'agency',
  duration_sec: 60,
  steps: ['Name the smallest step you can take now'],
};

const BY_FAMILY: Readonly<Record<LoopFamily, PracticeV11>> = {
  pressure: BREATH_4_6,
  overwhelm: BREATH_BOX_4,
  grief: HEART_HAND_BREATH,
  self_silencing: SPEAK_TRUTH_SENTENCE,
  agency: KEY_DOOR_LIST,
  transition: STEP_ACROSS_BRIDGE,
};

export function mockPracticeFor(
  family: LoopFamily,
  _trend: TrendState | null,
): PracticeV11 {
  return BY_FAMILY[family];
}

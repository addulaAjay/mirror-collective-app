/**
 * Strict readers for the rr-1.1 practice responses (handoff V1.1 §11–14):
 * `POST /echo/recommend-practice` and `POST /practice/complete`.
 *
 * The B7 routes return bare bodies; a `{ success, data }` envelope is
 * accepted too. Anything that does not match the contract returns null so the
 * client reports a `contract_violation` (§14: "Reject the invalid payload and
 * log a contract fault") instead of handing a half-formed practice to the
 * overlay or treating an unconfirmed completion as saved.
 *
 * The wire shapes are pinned by the backend's fixtures, synced into
 * ./__fixtures__/practice (recommend_*.json, complete_success.json,
 * error_*.json) and checked by v11.practiceFixtures.test.ts.
 */

import {
  LOOP_FAMILIES,
  TREND_STATES,
  type CompletePracticeResponseV11,
  type LoopFamily,
  type PracticeV11,
  type RecommendPracticeResponseV11,
  type TrendState,
} from './types';

type Obj = Record<string, unknown>;

function isObj(v: unknown): v is Obj {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isText(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}

/** The `data` of a `{ success, data }` envelope, or the body itself. */
function payload(body: unknown): Obj | null {
  if (isObj(body) && isObj(body.data)) return body.data;
  return isObj(body) ? body : null;
}

function toPractice(v: unknown): PracticeV11 | null {
  if (!isObj(v)) return null;
  const { id, title, type, duration_sec, steps } = v;
  if (!isText(id) || !isText(title)) return null;
  if (
    typeof duration_sec !== 'number' ||
    !Number.isFinite(duration_sec) ||
    duration_sec <= 0
  ) {
    return null;
  }
  if (!Array.isArray(steps) || steps.length === 0 || !steps.every(isText)) {
    return null;
  }
  return {
    id,
    title,
    type: typeof type === 'string' ? type : '',
    duration_sec,
    steps: [...steps],
  };
}

function toTrend(v: unknown): TrendState | null | undefined {
  if (v === null || v === undefined) return null;
  return (TREND_STATES as readonly unknown[]).includes(v)
    ? (v as TrendState)
    : undefined;
}

export function parseRecommendResponse(
  body: unknown,
): RecommendPracticeResponseV11 | null {
  const data = payload(body);
  if (data === null) return null;
  const { recommendation_id, snapshot_id, loop_family, config_version } = data;
  if (!isText(recommendation_id) || !isText(snapshot_id)) return null;
  if (!(LOOP_FAMILIES as readonly unknown[]).includes(loop_family)) return null;
  if (typeof config_version !== 'string') return null;
  const trend = toTrend(data.trend_state);
  if (trend === undefined) return null;
  const practice = toPractice(data.practice);
  if (practice === null) return null;
  return {
    recommendation_id,
    snapshot_id,
    loop_family: loop_family as LoopFamily,
    trend_state: trend,
    config_version,
    practice,
  };
}

export function parseCompleteResponse(
  body: unknown,
): CompletePracticeResponseV11 | null {
  const data = payload(body);
  if (data === null) return null;
  const { completion_id, completed_at } = data;
  if (!isText(completion_id) || !isText(completed_at)) return null;
  return { completion_id, completed_at };
}

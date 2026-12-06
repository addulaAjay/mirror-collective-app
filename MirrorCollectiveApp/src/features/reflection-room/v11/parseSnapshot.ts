/**
 * Strict rr-1.1 snapshot validation (handoff §14: "Reject the invalid payload
 * and log a contract fault … Never coerce invalid data to an emotional label").
 *
 * Hand-written rather than schema-library based: the app has no runtime schema
 * dependency and this is the only payload that needs one.
 */

import {
  LOOP_FAMILIES,
  TREND_STATES,
  type LoopV11,
  type MotifSessionRef,
  type SnapshotV11,
} from './types';

const MAX_LOOPS = LOOP_FAMILIES.length;
const SNAPSHOT_STATUSES = ['ready', 'insufficient_evidence', 'stale'];
const ANALYSIS_STATUSES = ['complete', 'pending', 'error'];
const TREND_STATUSES = ['available', 'insufficient_history'];
const INTENSITY_LABELS = ['low', 'medium', 'high'];

export class SnapshotContractError extends Error {
  constructor(message: string) {
    super(`rr-1.1 snapshot contract: ${message}`);
    this.name = 'SnapshotContractError';
  }
}

type Obj = Record<string, unknown>;

function fail(message: string): never {
  throw new SnapshotContractError(message);
}

function obj(value: unknown, where: string): Obj {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    fail(`${where} must be an object`);
  }
  return value as Obj;
}

function str(o: Obj, key: string, where: string): string {
  const v = o[key];
  if (typeof v !== 'string' || v.length === 0)
    fail(`${where}.${key} must be a string`);
  return v;
}

function strOrNull(o: Obj, key: string, where: string): string | null {
  return o[key] === null ? null : str(o, key, where);
}

function oneOf<T extends string>(
  o: Obj,
  key: string,
  allowed: readonly string[],
  where: string,
): T {
  const v = o[key];
  if (typeof v !== 'string' || !allowed.includes(v)) {
    fail(`${where}.${key} must be one of ${allowed.join('|')}`);
  }
  return v as T;
}

function parseLoop(raw: unknown, i: number): LoopV11 {
  const where = `loops[${i}]`;
  const o = obj(raw, where);
  const trendStatus = oneOf<LoopV11['trend_status']>(
    o,
    'trend_status',
    TREND_STATUSES,
    where,
  );
  const trendState =
    o.trend_state === null
      ? null
      : oneOf<NonNullable<LoopV11['trend_state']>>(
          o,
          'trend_state',
          TREND_STATES,
          where,
        );
  if ((trendState === null) !== (trendStatus === 'insufficient_history')) {
    fail(
      `${where}: trend_state is null exactly when trend_status is insufficient_history`,
    );
  }
  const score = o.intensity_score;
  if (
    typeof score !== 'number' ||
    !Number.isFinite(score) ||
    score < 0 ||
    score > 1
  ) {
    fail(`${where}.intensity_score must be a number in [0, 1]`);
  }
  if (typeof o.recently_changed !== 'boolean')
    fail(`${where}.recently_changed must be boolean`);
  const tags = o.pattern_tags;
  if (!Array.isArray(tags) || !tags.every(t => typeof t === 'string')) {
    fail(`${where}.pattern_tags must be a string array`);
  }
  return {
    loop_family: oneOf(o, 'loop_family', LOOP_FAMILIES, where),
    trend_state: trendState,
    trend_status: trendStatus,
    intensity_score: score,
    intensity_label: oneOf(o, 'intensity_label', INTENSITY_LABELS, where),
    last_seen: str(o, 'last_seen', where),
    recently_changed: o.recently_changed,
    icon_key: str(o, 'icon_key', where),
    reflection_line: str(o, 'reflection_line', where),
    action_label: str(o, 'action_label', where),
    pattern_tags: tags as string[],
  };
}

function parseMotif(raw: unknown): MotifSessionRef | null {
  if (raw === null) return null;
  const o = obj(raw, 'motif_session');
  return {
    id: str(o, 'id', 'motif_session'),
    motif_id: str(o, 'motif_id', 'motif_session'),
    expires_at: str(o, 'expires_at', 'motif_session'),
  };
}

export function parseSnapshot(raw: unknown): SnapshotV11 {
  const o = obj(raw, 'snapshot');
  if (!Array.isArray(o.loops)) fail('loops must be an array');
  if (o.loops.length > MAX_LOOPS) fail(`at most ${MAX_LOOPS} loops`);
  const loops = o.loops.map(parseLoop);
  const status = oneOf<SnapshotV11['status']>(
    o,
    'status',
    SNAPSHOT_STATUSES,
    'snapshot',
  );
  if (status !== 'ready' && loops.length > 0)
    fail(`status ${status} must have no loops`);
  const families = new Set(loops.map(l => l.loop_family));
  if (families.size !== loops.length) fail('one loop per family');

  return {
    snapshot_id: str(o, 'snapshot_id', 'snapshot'),
    config_version: str(o, 'config_version', 'snapshot'),
    generated_at: str(o, 'generated_at', 'snapshot'),
    observed_through: strOrNull(o, 'observed_through', 'snapshot'),
    status,
    analysis_status: oneOf(o, 'analysis_status', ANALYSIS_STATUSES, 'snapshot'),
    motif_session: parseMotif(o.motif_session ?? null),
    loops,
  };
}

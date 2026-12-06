/**
 * rr-1.1 practice response readers (handoff V1.1 §11–14): enveloped and bare
 * bodies are accepted; anything off-contract is rejected (null), never shown.
 */
import completeFixture from '../v11/__fixtures__/complete_practice.json';
import recommendFixture from '../v11/__fixtures__/recommend_practice.json';
import {
  parseCompleteResponse,
  parseRecommendResponse,
} from '../v11/parsePractice';

const REC = recommendFixture.data;

function withData(patch: Record<string, unknown>) {
  return { ...REC, ...patch };
}

function withPractice(patch: Record<string, unknown>) {
  return { ...REC, practice: { ...REC.practice, ...patch } };
}

describe('parseRecommendResponse', () => {
  it('reads the shared enveloped fixture', () => {
    const res = parseRecommendResponse(recommendFixture);
    expect(res).toEqual(REC);
  });

  it('accepts a bare body', () => {
    expect(parseRecommendResponse(REC)?.recommendation_id).toBe(
      REC.recommendation_id,
    );
  });

  it('accepts a null trend_state', () => {
    expect(
      parseRecommendResponse(withData({ trend_state: null }))?.trend_state,
    ).toBeNull();
  });

  it.each([
    ['non-object body', 'nope'],
    ['empty envelope', { success: true, data: null }],
    ['missing recommendation_id', withData({ recommendation_id: undefined })],
    ['empty snapshot_id', withData({ snapshot_id: '' })],
    ['unknown loop_family', withData({ loop_family: 'anxiety' })],
    ['unknown trend_state', withData({ trend_state: 'falling' })],
    ['non-string config_version', withData({ config_version: 11 })],
    ['missing practice', withData({ practice: undefined })],
    ['empty practice.title', withPractice({ title: '' })],
    ['missing practice.id', withPractice({ id: undefined })],
    ['zero duration', withPractice({ duration_sec: 0 })],
    ['string duration', withPractice({ duration_sec: '60' })],
    ['missing steps', withPractice({ steps: undefined })],
    ['empty steps', withPractice({ steps: [] })],
    ['non-string step', withPractice({ steps: ['a', 2] })],
  ])('rejects %s', (_name, body) => {
    expect(parseRecommendResponse(body)).toBeNull();
  });
});

describe('parseCompleteResponse', () => {
  it('reads the shared enveloped fixture', () => {
    expect(parseCompleteResponse(completeFixture)).toEqual(
      completeFixture.data,
    );
  });

  it('accepts a bare body', () => {
    expect(parseCompleteResponse(completeFixture.data)?.completion_id).toBe(
      completeFixture.data.completion_id,
    );
  });

  it.each([
    ['no completion_id', { success: true, data: { completed_at: 'x' } }],
    ['empty completion_id', { completion_id: '', completed_at: 'x' }],
    ['no completed_at', { completion_id: 'c1' }],
    ['empty object', {}],
  ])('rejects %s', (_name, body) => {
    expect(parseCompleteResponse(body)).toBeNull();
  });
});

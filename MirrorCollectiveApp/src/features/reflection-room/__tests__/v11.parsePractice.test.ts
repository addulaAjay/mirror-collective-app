/**
 * rr-1.1 practice response readers (handoff V1.1 §11–14): enveloped and bare
 * bodies are accepted; anything off-contract is rejected (null), never shown.
 */
import completeFixture from '../v11/__fixtures__/practice/complete_success.json';
import buildingFixture from '../v11/__fixtures__/practice/recommend_building_history.json';
import recommendFixture from '../v11/__fixtures__/practice/recommend_rising.json';
import {
  parseCompleteResponse,
  parseRecommendResponse,
} from '../v11/parsePractice';

const REC = recommendFixture.body;

function withData(patch: Record<string, unknown>) {
  return { ...REC, ...patch };
}

function withPractice(patch: Record<string, unknown>) {
  return { ...REC, practice: { ...REC.practice, ...patch } };
}

describe('parseRecommendResponse', () => {
  it('reads the shared backend fixture (bare body)', () => {
    expect(parseRecommendResponse(REC)).toEqual(REC);
  });

  it('reads the Building history fixture (null trend)', () => {
    expect(parseRecommendResponse(buildingFixture.body)).toEqual(
      buildingFixture.body,
    );
  });

  it('accepts a {success, data} envelope', () => {
    expect(
      parseRecommendResponse({ success: true, data: REC })?.recommendation_id,
    ).toBe(REC.recommendation_id);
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
  it('reads the shared backend fixture (bare body)', () => {
    expect(parseCompleteResponse(completeFixture.body)).toEqual(
      completeFixture.body,
    );
  });

  it('accepts a {success, data} envelope', () => {
    expect(
      parseCompleteResponse({ success: true, data: completeFixture.body })
        ?.completion_id,
    ).toBe(completeFixture.body.completion_id);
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

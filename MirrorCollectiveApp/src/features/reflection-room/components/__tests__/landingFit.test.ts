import {
  LANDING_ART_HEIGHT,
  LANDING_ART_MIN_HEIGHT,
  fitLandingArtHeight,
} from '../landingFit';

describe('fitLandingArtHeight', () => {
  it('keeps the Figma 300pt art when everything already fits (16 Pro)', () => {
    expect(
      fitLandingArtHeight({
        artHeight: LANDING_ART_HEIGHT,
        contentHeight: 680,
        viewportHeight: 760,
      }),
    ).toBe(LANDING_ART_HEIGHT);
  });

  // The owner's SE report: START sat below the fold of a scroll view with no
  // indicator, so it read as missing. The art gives up the overflow instead.
  it('shrinks the art by exactly the overflow so START fits (SE)', () => {
    expect(
      fitLandingArtHeight({
        artHeight: 300,
        contentHeight: 700,
        viewportHeight: 571,
      }),
    ).toBe(171);
  });

  it('grows back toward 300 when space frees up', () => {
    expect(
      fitLandingArtHeight({
        artHeight: 171,
        contentHeight: 500,
        viewportHeight: 571,
      }),
    ).toBe(242);
  });

  it('never shrinks below the floor — the screen scrolls instead', () => {
    expect(
      fitLandingArtHeight({
        artHeight: 300,
        contentHeight: 1200,
        viewportHeight: 571,
      }),
    ).toBe(LANDING_ART_MIN_HEIGHT);
  });

  it('ignores unmeasured layouts', () => {
    expect(
      fitLandingArtHeight({
        artHeight: 300,
        contentHeight: 0,
        viewportHeight: 0,
      }),
    ).toBe(300);
  });

  it('returns whole points so the art never jitters', () => {
    const h = fitLandingArtHeight({
      artHeight: 300,
      contentHeight: 700.4,
      viewportHeight: 571.2,
    });
    expect(Number.isInteger(h)).toBe(true);
  });
});

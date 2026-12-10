/**
 * EchoSignatureCard (rr-1.1): the one recognition card (handoff V1.1 §9).
 *  - family + trend (or Building history) + the snapshot's reflection line
 *  - no practice CTA: the card is not a button (§9 "July correction")
 *  - trend sets the accent colour; Building history is neutral grey
 *  - accessible text announces family, trend/Building history and intensity (§14)
 */

import { render } from '@testing-library/react-native';
import React from 'react';

(jest.requireMock('react-native-svg') as Record<string, unknown>).SvgXml =
  'SvgXml';

import { TRANSITION_ICON_SVG } from '@assets/reflection-room-ech0-map-assets/ReflectionRoomEchoMapAssets';
import { moderateScale } from '@theme';
import { MAX_FONT_SIZE_MULTIPLIER } from '@theme/fontScaling';

import EchoSignatureCard from '../components/EchoSignatureCard';
import {
  loopIconXml,
  mapIconBox,
  signatureIconBox,
  signatureIconXml,
} from '../components/loopIcons';
import { trendColor } from '../components/trendColors';
import firstObservation from '../v11/__fixtures__/first_observation.json';
import fourMixed from '../v11/__fixtures__/four_mixed.json';
import { parseSnapshot } from '../v11/parseSnapshot';
import type { LoopV11 } from '../v11/types';

const [griefSoftening, overwhelmRising, pressureSteady] =
  parseSnapshot(fourMixed).loops;
const firstObserved = parseSnapshot(firstObservation).loops[0];

function accent(loop: LoopV11): unknown {
  const { getByTestId } = render(<EchoSignatureCard loop={loop} />);
  // StyleSheet.flatten is an identity mock in jest.setup; merge by hand.
  const style = [getByTestId('rr-signature-card').props.style].flat(Infinity);
  return Object.assign({}, ...style).borderLeftColor;
}

describe('EchoSignatureCard (rr-1.1)', () => {
  it('renders the family in uppercase and the trend with a "- " prefix', () => {
    const { getByText } = render(<EchoSignatureCard loop={overwhelmRising} />);
    expect(getByText('OVERWHELM')).toBeTruthy();
    expect(getByText('- Rising')).toBeTruthy();
  });

  it('renders the reflection line from the snapshot, not local copy', () => {
    const custom: LoopV11 = {
      ...pressureSteady,
      reflection_line: 'A line only the backend knows.',
    };
    const { getByText } = render(<EchoSignatureCard loop={custom} />);
    expect(getByText('A line only the backend knows.')).toBeTruthy();
  });

  it('shows Building history (never a trend) when trend_state is null', () => {
    const { getByText, queryByText } = render(
      <EchoSignatureCard loop={firstObserved} />,
    );
    expect(getByText('- Building history')).toBeTruthy();
    expect(queryByText(/Steady|Rising|Softening/)).toBeNull();
    expect(getByText(firstObserved.reflection_line)).toBeTruthy();
  });

  it('renders SELF-SILENCING with the canonical hyphen', () => {
    const loop: LoopV11 = { ...pressureSteady, loop_family: 'self_silencing' };
    const { getByText } = render(<EchoSignatureCard loop={loop} />);
    expect(getByText('SELF-SILENCING')).toBeTruthy();
  });

  it('is not a button and offers no practice', () => {
    const { getByTestId, queryByText, queryByRole } = render(
      <EchoSignatureCard loop={overwhelmRising} />,
    );
    expect(getByTestId('rr-signature-card').props.accessibilityRole).not.toBe(
      'button',
    );
    expect(queryByRole('button')).toBeNull();
    expect(queryByText(/practice/i)).toBeNull();
    // The Mirror Moment action label belongs to Moment, not the card.
    expect(queryByText(overwhelmRising.action_label)).toBeNull();
  });

  it('announces family, trend and intensity in its accessibility label', () => {
    const { getByTestId } = render(
      <EchoSignatureCard loop={overwhelmRising} />,
    );
    expect(getByTestId('rr-signature-card').props.accessibilityLabel).toBe(
      'Overwhelm, Rising, high intensity. Everything feels like too much at once—start with one breath.',
    );
  });

  it('announces Building history for a first-observed pattern', () => {
    const { getByTestId } = render(<EchoSignatureCard loop={firstObserved} />);
    expect(getByTestId('rr-signature-card').props.accessibilityLabel).toMatch(
      /^Overwhelm, Building history, medium intensity\. /,
    );
  });

  it('colours the accent by trend, and neutral grey for Building history', () => {
    expect(accent(overwhelmRising)).toBe(trendColor('rising'));
    expect(accent(pressureSteady)).toBe(trendColor('steady'));
    expect(accent(griefSoftening)).toBe(trendColor('softening'));
    expect(accent(firstObserved)).toBe(trendColor(null));
    const all = new Set([
      trendColor('rising'),
      trendColor('steady'),
      trendColor('softening'),
      trendColor(null),
    ]);
    expect(all.size).toBe(4);
  });

  describe('icon (Figma 7938:2852 / 2860 / 2869)', () => {
    it('uses the Figma icon boxes: 40 tall, as wide as the glyph', () => {
      expect(signatureIconBox('overwhelm')).toEqual({ width: 26, height: 40 });
      expect(signatureIconBox('pressure')).toEqual({ width: 28, height: 40 });
      expect(signatureIconBox('grief')).toEqual({ width: 13, height: 40 });
    });

    it('keeps families with no Figma card inside a 40pt box', () => {
      for (const family of [
        'agency',
        'self_silencing',
        'transition',
      ] as const) {
        const box = signatureIconBox(family);
        expect(box.width).toBeLessThanOrEqual(40);
        expect(box.height).toBeLessThanOrEqual(40);
        expect(Math.max(box.width, box.height)).toBe(40);
      }
      // The agency arrow is wide: width capped at 40, height from its ratio.
      expect(signatureIconBox('agency').height).toBeLessThan(20);
    });

    it("uses Figma's Transition spiral (Dev-Master 7128:2792), not a placeholder", () => {
      expect(loopIconXml('transition')).toBe(TRANSITION_ICON_SVG);
      expect(TRANSITION_ICON_SVG).toContain('tr_paint0_linear');
      expect(TRANSITION_ICON_SVG).not.toContain('stroke-dasharray');
      // Cropped to Figma's 48×48 glyph; square, so a 40×40 Signature box.
      expect(signatureIconXml('transition')).toContain('viewBox="0 0 48 48"');
      expect(signatureIconBox('transition')).toEqual({ width: 40, height: 40 });
      expect(mapIconBox('transition')).toEqual({ width: 48, height: 48 });
    });

    it('crops each Signature SVG to its glyph (no glow padding)', () => {
      expect(signatureIconXml('grief')).toContain('viewBox="40 19 19.2 61.1"');
      expect(signatureIconXml('overwhelm')).toContain(
        'viewBox="146 371 40 61"',
      );
      expect(signatureIconXml('pressure')).toContain('viewBox="30 21 40 57.1"');
    });

    it('renders the SVG at the box size in a slot of the same size', () => {
      const { UNSAFE_getByType } = render(
        <EchoSignatureCard loop={griefSoftening} />,
      );
      const svg = UNSAFE_getByType('SvgXml' as never);
      expect(svg.props.width).toBe(moderateScale(13));
      expect(svg.props.height).toBe(moderateScale(40));
      expect(svg.props.preserveAspectRatio).toBe('xMidYMid meet');
      expect(svg.props.xml).toBe(signatureIconXml('grief'));
      const slot = Object.assign(
        {},
        ...[svg.parent?.props.style].flat(Infinity),
      );
      expect(slot.width).toBe(moderateScale(13));
      expect(slot.height).toBe(moderateScale(40));
      expect(slot.position).toBeUndefined();
    });
  });

  describe('heading (Figma 7938:2854: two texts, 8 gap, centred)', () => {
    it('renders family and trend as sibling texts in a centred wrapping row', () => {
      const { getByText, getByTestId } = render(
        <EchoSignatureCard loop={firstObserved} />,
      );
      const row = getByTestId('rr-signature-card-heading');
      const texts = row.findAll(n => (n.type as unknown) === 'Text');
      expect(texts).toEqual([
        getByText('OVERWHELM'),
        getByText('- Building history'),
      ]);
      const style = Object.assign({}, ...[row.props.style].flat(Infinity));
      expect(style).toMatchObject({
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        columnGap: 8,
      });
    });

    it('caps large-text scaling on the heading', () => {
      const { getByText } = render(
        <EchoSignatureCard loop={overwhelmRising} />,
      );
      expect(getByText('OVERWHELM').props.maxFontSizeMultiplier).toBe(
        MAX_FONT_SIZE_MULTIPLIER,
      );
      expect(getByText('- Rising').props.maxFontSizeMultiplier).toBe(
        MAX_FONT_SIZE_MULTIPLIER,
      );
    });
  });
});

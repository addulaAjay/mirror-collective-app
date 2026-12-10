/**
 * Echo Map node labels (Figma 7128:2770 etc.): a fixed font size computed up
 * front, never iOS adjustsFontSizeToFit. On the new architecture iOS ignores
 * minimumFontScale and shrinks fitted text down to 4pt whenever the first
 * layout box is a little short, which drew "Overwhelm" tiny on some cold
 * launches.
 */

import { MAX_FONT_SIZE_MULTIPLIER } from '@theme/fontScaling';

import {
  LABEL_WIDTH_EM,
  nodeLabelFont,
  nodeLabelText,
  NODE_LABEL_FILL,
} from '../v11/mapNodeLabel';
import { LOOP_FAMILIES } from '../v11/types';

describe('nodeLabelText', () => {
  it('puts one word per line and breaks Self-silencing after the hyphen', () => {
    expect(nodeLabelText('overwhelm')).toEqual({ text: 'Overwhelm', lines: 1 });
    expect(nodeLabelText('self_silencing')).toEqual({
      text: 'Self-\nsilencing',
      lines: 2,
    });
  });
});

describe('nodeLabelFont', () => {
  it('uses Figma 20/24 (Self-silencing 18/17) on a 100pt node at normal text size', () => {
    expect(nodeLabelFont('overwhelm', 100, 1)).toEqual({
      fontSize: 20,
      lineHeight: 24,
    });
    expect(nodeLabelFont('transition', 100, 1)).toEqual({
      fontSize: 20,
      lineHeight: 24,
    });
    expect(nodeLabelFont('self_silencing', 100, 1)).toEqual({
      fontSize: 18,
      lineHeight: 17,
    });
  });

  it('scales with the node on smaller screens', () => {
    const se = nodeLabelFont('overwhelm', 95.4, 1);
    expect(se.fontSize).toBeCloseTo(19.08, 2);
    expect(se.lineHeight).toBeCloseTo(22.9, 1);
  });

  it('is the same on every call (no layout-dependent shrink)', () => {
    const a = nodeLabelFont('overwhelm', 100, 1);
    for (let i = 0; i < 10; i += 1) {
      expect(nodeLabelFont('overwhelm', 100, 1)).toEqual(a);
    }
  });

  it('grows with large text, up to the app cap, while every label still fits its node', () => {
    for (const nodeSize of [100, 95.4]) {
      for (const scale of [1, 1.2, 1.3, 2, 3.1]) {
        for (const family of LOOP_FAMILIES) {
          const { fontSize } = nodeLabelFont(family, nodeSize, scale);
          const base =
            (family === 'self_silencing' ? 18 : 20) * (nodeSize / 100);
          expect(fontSize).toBeLessThanOrEqual(
            base * MAX_FONT_SIZE_MULTIPLIER + 1e-9,
          );
          expect(fontSize * LABEL_WIDTH_EM[family]).toBeLessThanOrEqual(
            nodeSize * NODE_LABEL_FILL + 1e-9,
          );
        }
      }
    }
    // Short names get the full cap; "Overwhelm" stops where it fills the node.
    expect(nodeLabelFont('grief', 100, 2).fontSize).toBeCloseTo(26, 5);
    expect(nodeLabelFont('overwhelm', 100, 2).fontSize).toBeLessThan(22);
    expect(nodeLabelFont('overwhelm', 100, 2).fontSize).toBeGreaterThan(20);
  });

  it('follows a smaller system text size down', () => {
    expect(nodeLabelFont('grief', 100, 0.85).fontSize).toBeCloseTo(17, 5);
  });
});

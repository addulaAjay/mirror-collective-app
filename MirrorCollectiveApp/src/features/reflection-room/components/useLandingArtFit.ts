import { useCallback, useRef, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';

import { LANDING_ART_HEIGHT, fitLandingArtHeight } from './landingFit';

export interface LandingArtFit {
  artHeight: number;
  onLayout: (e: LayoutChangeEvent) => void;
  onContentSizeChange: (w: number, h: number) => void;
}

/**
 * Short screens: the archway gives up the column's overflow so the CTA stays
 * on screen (landingFit.ts). Below its floor the ScrollView takes over.
 * Spread the handlers onto the ScrollView that holds the art.
 */
export function useLandingArtFit(): LandingArtFit {
  const [artHeight, setArtHeight] = useState(LANDING_ART_HEIGHT);
  const renderedArt = useRef(LANDING_ART_HEIGHT);
  renderedArt.current = artHeight;
  // Each content measurement is paired with the art height it was laid out
  // with, so a late viewport event can never apply the same overflow twice.
  const measure = useRef({ viewport: 0, content: 0, art: LANDING_ART_HEIGHT });
  const refit = useCallback(() => {
    const m = measure.current;
    setArtHeight(
      fitLandingArtHeight({
        artHeight: m.art,
        contentHeight: m.content,
        viewportHeight: m.viewport,
      }),
    );
  }, []);

  const onLayout = useCallback(
    (e: LayoutChangeEvent) => {
      measure.current = {
        ...measure.current,
        viewport: e.nativeEvent.layout.height,
      };
      refit();
    },
    [refit],
  );

  const onContentSizeChange = useCallback(
    (_w: number, h: number) => {
      measure.current = {
        ...measure.current,
        content: h,
        art: renderedArt.current,
      };
      refit();
    },
    [refit],
  );

  return { artHeight, onLayout, onContentSizeChange };
}

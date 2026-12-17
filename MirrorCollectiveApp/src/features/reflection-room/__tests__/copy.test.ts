/**
 * Snapshot-style assertions on the canonical copy module.
 * Guards against accidental paraphrasing or punctuation drift.
 *
 * Source: Figma Dev-Master takes precedence (Product, 2026-12-13); the
 * handoff (03_UI_DEVELOPER_HANDOFF.md §12, V1.1) fills gaps with no frame.
 */

import {
  LANDING_INFO_PAGES,
  LANDING,
  QUIZ_PROMPTS,
  QUIZ_FOOTER,
  QUIZ_TUNING,
  QUIZ_ERROR,
  TODAYS_MOTIF,
  ECHO_SIGNATURE,
  ECHO_MAP,
  MIRROR_MOMENT,
  displayLoopName,
  displayLoopUpper,
  displayMotifName,
  displayMotifUpper,
  toneSignatureLabel,
  trendSignatureLabel,
  toneMapLabel,
  intensityMapLabel,
} from '../copy/strings';

describe('Reflection Room canonical copy (UI handoff §12)', () => {
  describe('Landing info overlay (Figma 7128:9701, 7128:9679)', () => {
    it('has the two Dev-Master pages in order', () => {
      expect(LANDING_INFO_PAGES).toHaveLength(2);
      expect(LANDING_INFO_PAGES[0].title).toBe('WELCOME TO\nREFLECTION ROOM');
      expect(LANDING_INFO_PAGES[0].subtitle).toBe(
        'A quick check-in with yourself.',
      );
      expect(LANDING_INFO_PAGES[0].tagline).toBe('Change starts here.');
      expect(LANDING_INFO_PAGES[1].title).toBe('ONE SMALL STEP,\nEVERY DAY');
      expect(LANDING_INFO_PAGES[1].note).toContain('—');
      expect(LANDING_INFO_PAGES[1].tagline).toBe('See it. Shift it.');
    });
  });

  describe('§12.2 Landing', () => {
    it('matches the hub, Figma node 7128:9712, verbatim', () => {
      expect(LANDING.eyebrow).toBe('REFLECTION ROOM');
      expect(LANDING.subhead).toBe('See it. Choose what comes next.');
      expect(LANDING.ctaEchoSignature).toBe('ECHO SIGNATURE');
      expect(LANDING.ctaEchoMap).toBe('ECHO MAP');
      expect(LANDING.ctaMirrorMoment).toBe('MIRROR MOMENT');
      expect(LANDING.resetNote).toBe(
        'Your Reflection Room results will be reset every 24 hours. You can retake the Reflection Room quiz to arrive at a new set of results depending on your emotional state.',
      );
      expect(LANDING.failHeader).toBe('RESULTS NOT AVAILABLE');
    });

    it('drops the motif tap hint and Recalibrate (not in Figma)', () => {
      expect(LANDING).not.toHaveProperty('motifTapHint');
      expect(LANDING).not.toHaveProperty('recalibrate');
    });
  });

  describe('§12.4 Quiz prompts (CANONICAL)', () => {
    it('matches Figma exactly', () => {
      expect(QUIZ_PROMPTS.q1).toBe('How are you arriving today?');
      expect(QUIZ_PROMPTS.q2).toBe(
        'What intention would you like to bring into your Reflection Room today?',
      );
      expect(QUIZ_PROMPTS.q3).toBe(
        'Which of these speaks to you the most today?',
      );
      expect(QUIZ_PROMPTS.q4).toBe(
        'What kind of message would help right now?',
      );
    });

    it('has separate footer microcopy for word vs icon options', () => {
      expect(QUIZ_FOOTER.word).toContain('the word that resonates');
      expect(QUIZ_FOOTER.icon).toContain('the option that resonates');
    });
  });

  describe('§12.5–12.7 Quiz states', () => {
    it('uses exact tuning eyebrow with ellipsis', () => {
      expect(QUIZ_TUNING.eyebrow).toBe('YOUR REFLECTION IS TUNING...');
    });
    it('uses canonical error copy', () => {
      expect(QUIZ_ERROR.header).toBe('RESULTS NOT AVAILABLE');
      expect(QUIZ_ERROR.body).toContain('uncover your patterns');
    });
  });

  describe('Today’s Motif (Figma 7128:5771)', () => {
    it('has the app-local description for Spiral only', () => {
      expect(TODAYS_MOTIF.description).toEqual({
        spiral:
          'Spiral suggests you may be working through change, growth, or something you’re still integrating.',
      });
    });
  });

  describe('§12.8 Echo Signature', () => {
    it('loading reuses the quiz tuning paragraph (Figma 7128:7806)', () => {
      expect(ECHO_SIGNATURE.loadingBody).toBe(
        'Your reflection is taking shape.',
      );
      expect(ECHO_SIGNATURE.loadingDetail).toBe(QUIZ_TUNING.body);
    });

    it('has canonical state strings', () => {
      expect(ECHO_SIGNATURE.eyebrow).toBe('ECHO SIGNATURE');
      expect(ECHO_SIGNATURE.loadingHeader).toBe(
        'YOUR ECHO SIGNATURE IS LOADING...',
      );
      expect(ECHO_SIGNATURE.errorHeader).toBe('RESULTS NOT AVAILABLE');
    });

    it('uses the handoff V1.1 §7/§14 empty, stale and no-active copy verbatim', () => {
      expect(ECHO_SIGNATURE.noEvidenceBody).toBe(
        'Your map is taking shape. Share a reflection to begin noticing patterns.',
      );
      expect(ECHO_SIGNATURE.staleBody).toBe(
        'Share a new reflection to refresh your map.',
      );
      expect(ECHO_SIGNATURE.noActiveBody).toBe(
        'No strong patterns to show from your recent reflections.',
      );
      expect(ECHO_SIGNATURE.openMirrorChat).toBe('OPEN MIRROR CHAT');
    });

    // Figma 7128:7137 wins (Product, 2026-12-13): Signature's none-found
    // state uses Figma's copy and GO HOME. Map and Moment keep noActiveBody.
    it('uses the Figma 7128:7137 none-found copy and GO HOME', () => {
      expect(ECHO_SIGNATURE.noneFoundBody).toBe('All quiet for now.');
      expect(ECHO_SIGNATURE.goHome).toBe('GO HOME');
    });

    it('claims calm only in the Figma none-found line, and has no practice CTA (handoff §9, §14)', () => {
      const rest = Object.entries(ECHO_SIGNATURE).filter(
        ([key]) => key !== 'noneFoundBody',
      );
      expect(JSON.stringify(rest)).not.toMatch(/quiet|calm/i);
      expect(JSON.stringify(ECHO_SIGNATURE)).not.toMatch(/practice/i);
    });
  });

  describe('§12.9 Echo Map', () => {
    it('uses the fixed footer string verbatim', () => {
      expect(ECHO_MAP.footer).toBe('This is a mirror, not a label.');
    });
    it('preserves both info-overlay headers', () => {
      expect(ECHO_MAP.infoOverlay1.header).toBe('WHAT IS THE ECHO MAP?');
      expect(ECHO_MAP.infoOverlay2.header).toBe('HOW TO READ YOUR ECHO MAP');
    });

    it('info 1 matches Figma 7128:2361 verbatim (double spaces normalised)', () => {
      expect(ECHO_MAP.infoOverlay1.body).toBe(
        'The Echo Map shows how your inner patterns move over time — stress, clarity, grief, confidence, pressure. The closer a pattern is to you, the more it’s influencing your mood, energy, and decisions right now. As it softens, it moves outward.\n\nThis isn’t a score. It’s awareness — made visible.',
      );
      expect(ECHO_MAP.infoOverlay1.footer).toBe(
        'If you can see the pattern, you can change it. If you can’t, it quietly runs the show.',
      );
    });

    it('info 2 matches Figma 7128:2369 verbatim', () => {
      expect(ECHO_MAP.infoOverlay2.subhead).toBe('Distance = influence');
      expect(ECHO_MAP.infoOverlay2.list).toEqual([
        {
          lead: 'Near YOU:',
          text: 'Actively shaping how you feel, think, or react right now.',
        },
        {
          lead: 'Middle orbit:',
          text: 'Still present, but no longer in control.',
        },
        {
          lead: 'Outer orbit:',
          text: 'Easing. Less pull. Integration happening.',
        },
      ]);
      expect(ECHO_MAP.infoOverlay2.footer).toBe(
        'Patterns move as you do.\nSmall shifts add up.\nThis map isn’t you — it reflects what you’re working through.',
      );
    });

    it('has no double spaces anywhere', () => {
      expect(JSON.stringify(ECHO_MAP)).not.toMatch(/ {2}/);
      expect(JSON.stringify(MIRROR_MOMENT)).not.toMatch(/ {2}/);
    });
  });

  describe('§12.10 Mirror Moment', () => {
    it('uses canonical headers', () => {
      expect(MIRROR_MOMENT.eyebrow).toBe('MIRROR MOMENT');
      expect(MIRROR_MOMENT.subhead).toBe('Choose one small shift.');
      expect(MIRROR_MOMENT.completeHeader).toBe('PRACTICE COMPLETE');
    });

    it('Practice Complete matches Figma 7128:8153 verbatim', () => {
      expect(MIRROR_MOMENT.completeBody).toBe(
        'Nice. You noticed it. You shifted it.\nThe more you notice, the easier it gets to choose differently.',
      );
      expect(MIRROR_MOMENT.goToReflectionRoom).toBe('GO TO REFLECTION ROOM');
      expect(MIRROR_MOMENT).not.toHaveProperty('postCompleteCtas');
    });

    it('the practice overlay matches Figma 7128:8861 (header; DONE only)', () => {
      expect(MIRROR_MOMENT.practiceHeader).toBe('TWO MINUTE PRACTICE');
      expect(MIRROR_MOMENT.done).toBe('DONE');
      for (const gone of [
        'helpfulQuestion',
        'helpfulYes',
        'helpfulNo',
        'closePractice',
      ]) {
        expect(MIRROR_MOMENT).not.toHaveProperty(gone);
      }
    });

    it('info 1 matches Figma 7128:8835 verbatim', () => {
      expect(MIRROR_MOMENT.infoOverlay1.body).toBe(
        'A Mirror Moment is a 2-minute reset that turns awareness into action.\nAfter you see your patterns, this is where you shift them.\nYou’ll use breath, focus, and simple prompts to interrupt stress, emotion, or autopilot — and respond with intention instead of reacting.\n\nSmall moments like this are what create real change.',
      );
    });

    it('info 3 matches Figma 7128:8853 verbatim', () => {
      expect(MIRROR_MOMENT.infoOverlay3.body).toBe(
        'Each Mirror Moment gently updates your Reflection Room — helping you see what’s shifting over time, not just how you feel right now.',
      );
    });

    // Figma wins (Product, 2026-12-13): the two-minute and "shifted it"
    // claims appear only where Figma puts them (overlay header, Practice
    // Complete, info cards), never in app-authored lines such as the outcome
    // messages.
    const FIGMA_KEYS = new Set([
      'infoOverlay1',
      'infoOverlay3',
      'practiceHeader',
      'completeBody',
    ]);
    const appAuthored = (): string =>
      JSON.stringify(
        Object.fromEntries(
          Object.entries(MIRROR_MOMENT).filter(([key]) => !FIGMA_KEYS.has(key)),
        ),
      );

    it('makes a two-minute claim only where Figma does', () => {
      expect(MIRROR_MOMENT.practiceHeader).toMatch(/two minute/i);
      expect(appAuthored()).not.toMatch(/two[- ]minute|2-minute/i);
    });

    it('makes a change claim only where Figma does', () => {
      expect(MIRROR_MOMENT.completeBody).toMatch(/shifted it/);
      expect(appAuthored()).not.toMatch(
        /updates your Reflection Room|improv|shifted it/i,
      );
    });

    it('formats the cooldown message with and without a time', () => {
      expect(MIRROR_MOMENT.cooldown('tomorrow at 9:30 AM')).toBe(
        'This practice is resting until tomorrow at 9:30 AM. You can choose another shift.',
      );
      expect(MIRROR_MOMENT.cooldown(null)).toBe(
        'This practice is resting for now. You can choose another shift.',
      );
    });
  });

  describe('§12.11 Display labels', () => {
    it('maps loop_id to canonical Title-case', () => {
      expect(displayLoopName('pressure')).toBe('Pressure');
      expect(displayLoopName('self_silencing')).toBe('Self-silencing');
      expect(displayLoopUpper('self_silencing')).toBe('SELF-SILENCING');
    });

    it('maps motif_id to canonical labels with multi-word casing', () => {
      expect(displayMotifName('burst')).toBe('Radiant Burst');
      expect(displayMotifName('tear')).toBe('Water Drop');
      expect(displayMotifName('brick')).toBe('Brick Stack');
      expect(displayMotifUpper('burst')).toBe('RADIANT BURST');
    });

    it('Echo Signature card tone has the "- " prefix', () => {
      expect(toneSignatureLabel('rising')).toBe('- Rising');
      expect(toneSignatureLabel('steady')).toBe('- Steady');
      expect(toneSignatureLabel('softening')).toBe('- Softening');
    });

    it('rr-1.1 Signature trend label shows Building history for a null trend', () => {
      expect(trendSignatureLabel('rising')).toBe('- Rising');
      expect(trendSignatureLabel(null)).toBe('- Building history');
    });

    it('Echo Map overlay tone is bare title-case (no prefix)', () => {
      expect(toneMapLabel('rising')).toBe('Rising');
      expect(toneMapLabel('steady')).toBe('Steady');
      expect(toneMapLabel('softening')).toBe('Softening');
    });

    it('Echo Map overlay intensity is uppercase + " INTENSITY"', () => {
      expect(intensityMapLabel('High')).toBe('HIGH INTENSITY');
      expect(intensityMapLabel('Medium')).toBe('MEDIUM INTENSITY');
      expect(intensityMapLabel('Low')).toBe('LOW INTENSITY');
    });
  });
});

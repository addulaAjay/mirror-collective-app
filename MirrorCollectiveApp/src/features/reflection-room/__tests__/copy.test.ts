/**
 * Snapshot-style assertions on the canonical copy module.
 * Guards against accidental paraphrasing or punctuation drift.
 *
 * Source: 03_UI_DEVELOPER_HANDOFF.md §12.
 */

import {
  LANDING_INFO_PAGES,
  LANDING,
  QUIZ_PROMPTS,
  QUIZ_FOOTER,
  QUIZ_TUNING,
  QUIZ_ERROR,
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
    it('matches Figma node 4791-2304 verbatim', () => {
      expect(LANDING.eyebrow).toBe('REFLECTION ROOM');
      expect(LANDING.subhead).toBe('See it. Choose what comes next.');
      expect(LANDING.motifTapHint).toBe(
        'Tap on motif to view your current Echo Signature.',
      );
      expect(LANDING.ctaOpenEchoMap).toBe('OPEN ECHO MAP');
      expect(LANDING.ctaMirrorMoment).toBe('MIRROR MOMENT');
      expect(LANDING.failHeader).toBe('RESULTS NOT AVAILABLE');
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

  describe('§12.8 Echo Signature', () => {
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

    it('never claims calm and has no practice CTA (handoff §9, §14)', () => {
      const all = JSON.stringify(ECHO_SIGNATURE);
      expect(all).not.toMatch(/quiet|calm/i);
      expect(all).not.toMatch(/practice/i);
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
  });

  describe('§12.10 Mirror Moment', () => {
    it('uses canonical headers', () => {
      expect(MIRROR_MOMENT.eyebrow).toBe('MIRROR MOMENT');
      expect(MIRROR_MOMENT.subhead).toBe('Choose one small shift.');
      expect(MIRROR_MOMENT.completeHeader).toBe('PRACTICE COMPLETE');
    });

    it('uses the V1.1 completion copy (handoff §9, §14)', () => {
      expect(MIRROR_MOMENT.completeBody).toBe(
        'Practice saved. One small step taken.',
      );
      expect(MIRROR_MOMENT.postCompleteCtas).toEqual({
        backToReflectionRoom: 'Back to Reflection Room',
        backHome: 'Back Home',
      });
    });

    it('never claims a fixed two-minute length (handoff §12)', () => {
      const all = JSON.stringify(MIRROR_MOMENT);
      expect(all).not.toMatch(/two[- ]minute|2-minute/i);
    });

    it('never says a practice changes patterns or scores (handoff §8, §14)', () => {
      const all = JSON.stringify(MIRROR_MOMENT);
      expect(all).not.toMatch(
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

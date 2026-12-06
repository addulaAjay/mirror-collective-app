/**
 * Canonical English copy for Reflection Room V1.
 *
 * Source of truth: 03_UI_DEVELOPER_HANDOFF.md §12 (canonical) and
 * 08_FIGMA_ALIGNMENT_DELTA.md (per-node Figma strings).
 *
 * RULES:
 *  - Match exactly, including em-dashes, apostrophes, and punctuation.
 *  - Do not paraphrase or adjust tone.
 *  - When §12 and Figma diverge, §12 wins.
 *  - Em-dashes are real `—` characters; curly apostrophes are `’`.
 *  - Backend snake_case IDs are converted to display labels via DISPLAY_*
 *    maps below — never hardcode display labels at call sites.
 */

import type { IntensityLabel, LoopId, MotifId, ToneState } from '../types/ids';

// ---------------------------------------------------------------------------
// 12.1 — First-time Welcome (3 onboarding overlays — node 4654-3338)
// ---------------------------------------------------------------------------

export const WELCOME_OVERLAYS = [
  {
    eyebrow: 'WELCOME TO REFLECTION ROOM',
    headline: 'Catch the Pattern.',
    body: 'Notice the feeling. See it repeat. Watch it shift.',
    tagline: 'Change starts here.',
  },
  {
    eyebrow: 'ONE SMALL STEP, EVERY DAY',
    headline: 'Your emotional snapshot — right now.',
    body: 'Your pattern, in real time. What’s rising. What’s steady. One small step to shift it.',
    tagline: 'See it. Shift it.',
  },
  {
    eyebrow: 'SEE YOUR PATTERNS CLEARLY',
    headline:
      'Your Echo Map shows what’s strongest — and what’s ready to shift.',
    body: 'Your Echo Map shows what’s strongest, what’s softening, and what keeps repeating. Your Mirror Moment gives you one small action to shift it.',
    tagline: 'You can’t change what you can’t see.',
  },
] as const;

// ---------------------------------------------------------------------------
// 12.2 — Reflection Room landing (node 4791-2304, Homescreen RR CTA)
// CTA labels confirmed via Figma MCP get_screenshot on 2026-05-03:
//   primary CTA  → "OPEN ECHO MAP"
//   secondary CTA → "MIRROR MOMENT"
// (Both Component 4 secondary-style buttons. Body line invites the user to
//  tap the motif itself to enter Echo Signature.)
// ---------------------------------------------------------------------------

export const LANDING = {
  eyebrow: 'REFLECTION ROOM',
  subhead: 'See it. Choose what comes next.',
  motifTapHint: 'Tap on motif to view your current Echo Signature.',
  ctaOpenEchoMap: 'OPEN ECHO MAP',
  ctaMirrorMoment: 'MIRROR MOMENT',
  failHeader: 'RESULTS NOT AVAILABLE',
  failBody: 'We couldn’t load your reflection room right now.',
  failRetry: 'TRY AGAIN',
  // Figma 7938:2883 (hub footer).
  resetNote:
    'Your Reflection Room results will be reset every 24 hours. You can retake the Reflection Room quiz to arrive at a new set of results depending on your emotional state.',
  // Handoff V1.1 §8 voluntary retake. No Figma frame yet (designer list).
  recalibrate: 'RECALIBRATE',
} as const;

// ---------------------------------------------------------------------------
// 12.3 — Quiz entry (node 4654-3272)
// ---------------------------------------------------------------------------

export const QUIZ_ENTRY = {
  eyebrow: 'REFLECTION ROOM',
  body: 'Where awareness turns into real change. Small moments. Real change. Over time. A quick reflection helps you access the space you need right now.',
  ambientToggle: 'Ambient Sounds',
} as const;

// ---------------------------------------------------------------------------
// 12.4 — Quiz prompts (CANONICAL — match exactly)
// ---------------------------------------------------------------------------

export const QUIZ_PROMPTS = {
  q1: 'How are you arriving today?',
  q2: 'What intention would you like to bring into your Reflection Room today?',
  q3: 'Which of these speaks to you the most today?',
  q4: 'What kind of message would help right now?',
} as const;

export const QUIZ_FOOTER = {
  // Q1, Q2, Q4 — word options
  word: 'Choose the word that resonates. There’s no right answer.',
  // Q3 — icon options
  icon: 'Choose the option that resonates. There’s no right answer.',
} as const;

// ---------------------------------------------------------------------------
// 12.5 — Quiz tuning state
// ---------------------------------------------------------------------------

export const QUIZ_TUNING = {
  eyebrow: 'YOUR REFLECTION IS TUNING...',
  status: 'Your reflection is taking shape.',
  body: 'You’ll enter your Reflection Room in a moment. This is where the Mirror begins to understand your patterns more clearly.',
} as const;

// ---------------------------------------------------------------------------
// 12.6 — Today's Motif reveal
// ---------------------------------------------------------------------------

export const TODAYS_MOTIF = {
  eyebrow: 'TODAY’S MOTIF',
  // Motif name shown UPPERCASE — derived from MotifId via displayMotifName()
} as const;

// ---------------------------------------------------------------------------
// 12.7 — Quiz error state
// ---------------------------------------------------------------------------

export const QUIZ_ERROR = {
  header: 'RESULTS NOT AVAILABLE',
  body: 'We weren’t able to shape your results this time. Let’s try again to uncover your patterns.',
} as const;

// ---------------------------------------------------------------------------
// 12.8 — Echo Signature (node 4654-3274)
// ---------------------------------------------------------------------------

export const ECHO_SIGNATURE = {
  eyebrow: 'ECHO SIGNATURE',
  subhead: 'Recognize and implement any changes in your life.',
  loadingHeader: 'YOUR ECHO SIGNATURE IS LOADING...',
  loadingBody: 'Your reflection is taking shape.',
  errorHeader: 'RESULTS NOT AVAILABLE',
  errorBody: 'We couldn’t load your Echo Signature right now.',
  tryAgain: 'TRY AGAIN',
  openEchoMap: 'OPEN ECHO MAP',
  // rr-1.1 states (handoff V1.1 §7, §14). Bodies are the handoff's exact copy;
  // the headers have no Figma frame yet (designer list in the QA report).
  noEvidenceHeader: 'NO PATTERNS YET',
  noEvidenceBody:
    'Your map is taking shape. Share a reflection to begin noticing patterns.',
  staleHeader: 'NO RECENT REFLECTIONS',
  staleBody: 'Share a new reflection to refresh your map.',
  noActiveHeader: 'NO LOOPS FOUND',
  noActiveBody: 'No strong patterns to show from your recent reflections.',
  openMirrorChat: 'OPEN MIRROR CHAT',
  // Notices over a kept snapshot (§14: pending/failed analysis, failed refresh).
  analysisPending: 'We’re still reading your latest reflection.',
  analysisError: 'We couldn’t read your latest reflection yet.',
  refreshFailed: 'We couldn’t refresh your Echo Signature.',
  asOfPrefix: 'Showing patterns as of',
  retry: 'Retry',
  // Offline (§14 "Snapshot network failure") and stale last-updated time.
  // No Figma frames yet (designer list in the visual-QA reports).
  offline: 'You’re offline. Showing your last saved patterns.',
  offlineBody: 'You’re offline. Check your connection and try again.',
  lastUpdatedPrefix: 'Last updated',
} as const;

/**
 * Private Mode mask (§14 "Mask specifics until Reveal"), shared by Echo
 * Signature, Echo Map and Mirror Moment. No Figma frame yet.
 */
export const PRIVATE_MODE = {
  header: 'PRIVATE MODE',
  body: 'Your patterns are hidden while Private Mode is on.',
  reveal: 'REVEAL',
  revealLabel: 'Reveal patterns',
} as const;

// ---------------------------------------------------------------------------
// 12.9 — Echo Map (node 4654-2881)
// ---------------------------------------------------------------------------

export const ECHO_MAP = {
  eyebrow: 'ECHO MAP',
  // Dev-Master 7128:2745.
  subhead: 'See what’s repeating, and ready to change.',
  footer: 'This is a mirror, not a label.',
  viewMirrorMoment: 'VIEW MIRROR MOMENT',
  // rr-1.1 text legend (handoff V1.1 §9: always show a text legend). No Figma
  // frame yet — designer list in docs/visual-qa/reflection-room-echo-map.md.
  legendDistance: 'Closer to YOU = stronger right now',
  legendColour: 'Colour shows the trend, not how strong it is',
  refreshFailed: 'We couldn’t refresh your Echo Map.',
  tapOverlayContinue: 'click anywhere to continue',
  loadingHeader: 'YOUR ECHO MAP IS LOADING...',
  errorHeader: 'RESULTS NOT AVAILABLE',
  errorBody: 'We couldn’t load your Echo Map right now.',
  updateMyMirror: 'Update My Mirror',
  tuneSignature: 'Tune Signature',
  continueToMirrorMoment: 'Continue to Mirror Moment',
  // Rewritten for V1.1 §9/§14 (distance = intensity only, colour = trend
  // only, no improvement claims, the six families). Pending Product sign-off
  // (PLAN §9 "Echo Map info overlay copy").
  infoOverlay1: {
    header: 'WHAT IS THE ECHO MAP?',
    body: 'The Echo Map shows the patterns that are showing up in your reflections right now — overwhelm, pressure, agency, transition, grief and self-silencing. Each pattern sits closer to YOU the stronger it is right now. This isn’t a score. It’s awareness, made visible.',
    footer:
      'If you can see the pattern, you can change it. If you can’t, it quietly runs the show.',
  },
  infoOverlay2: {
    header: 'HOW TO READ YOUR ECHO MAP',
    subhead: 'Distance = strength right now',
    body: 'Closer to YOU: stronger right now.\nFurther out: present, with less strength right now.\nColour shows the trend: rising, steady or softening. Grey means Building history — not enough reflections yet to show a trend.',
    footer:
      'Patterns change as you do. This map isn’t you — it reflects what you’re working through.',
  },
} as const;

// ---------------------------------------------------------------------------
// 12.10 — Mirror Moment (node 4654-3335)
// ---------------------------------------------------------------------------

export const MIRROR_MOMENT = {
  eyebrow: 'MIRROR MOMENT',
  subhead: 'Choose one small shift.',
  backNav: 'Back',
  continue: 'CONTINUE',
  loadingHeader: 'YOUR MIRROR MOMENT IS LOADING...',
  loadingBody: 'Please wait.',
  errorHeader: 'RESULTS NOT AVAILABLE',
  errorBody: 'We couldn’t load your Mirror Moment right now.',
  tryAgain: 'TRY AGAIN',
  refreshFailed: 'We couldn’t refresh your Mirror Moment.',
  // rr-1.1 practice outcomes (handoff V1.1 §11, §13, §14). No Figma frames
  // yet (designer list in docs/visual-qa/reflection-room-mirror-moment.md).
  cooldown: (when: string | null): string =>
    when === null
      ? 'This practice is resting for now. You can choose another shift.'
      : `This practice is resting until ${when}. You can choose another shift.`,
  noPractice:
    'There’s no practice for this pattern right now. You can choose another shift.',
  staleSnapshot: 'Your patterns just updated. Choose again, then tap Continue.',
  recommendError: 'We couldn’t load that practice. Tap Continue to try again.',
  // Practice overlay (Dev-Master 7128:8861). §12: durations are estimates,
  // so the header makes no "two minute" claim.
  practiceHeader: 'YOUR PRACTICE',
  practiceLoading: 'Finding your practice…',
  helpfulQuestion: 'Was this helpful? (optional)',
  helpfulYes: 'Yes',
  helpfulNo: 'Not really',
  done: 'DONE',
  closePractice: 'Close practice',
  saving: 'Saving…',
  completeFailed: 'We couldn’t save your practice. Tap Done to try again.',
  // Completion (handoff §9, §14 "Practice completion language").
  completeHeader: 'PRACTICE COMPLETE',
  completeBody: 'Practice saved. One small step taken.',
  infoOverlay1: {
    header: 'WHAT IS A MIRROR MOMENT?',
    body: 'A Mirror Moment is a short reset that turns awareness into action. After you see your patterns, this is where you respond to them. You’ll use breath, focus, and simple prompts to interrupt stress, emotion, or autopilot — and respond with intention instead of reacting. Small moments like this add up.',
  },
  infoOverlay2: {
    header: 'WHEN SHOULD I USE IT?',
    body: 'When you feel overwhelmed or emotionally tight\nBefore a hard conversation\nWhen your thoughts are spiraling\nWhen you want to reset without overthinking',
  },
  infoOverlay3: {
    header: 'WHAT HAPPENS AFTER?',
    body: 'Your practice is saved. Your patterns change only from what you share in your own words, so finishing a practice never changes them by itself.',
  },
  postCompleteCtas: {
    backToReflectionRoom: 'Back to Reflection Room',
    backHome: 'Back Home',
  },
} as const;

// ---------------------------------------------------------------------------
// 12.11 — Display-label maps (apply when rendering backend IDs)
// ---------------------------------------------------------------------------

const LOOP_DISPLAY: Record<LoopId, string> = {
  pressure: 'Pressure',
  overwhelm: 'Overwhelm',
  grief: 'Grief',
  // §12.11 footnote: Figma renders "Self- silencing" with a space; canonical
  // is "Self-silencing" (no space). Default to canonical.
  self_silencing: 'Self-silencing',
  agency: 'Agency',
  transition: 'Transition',
};

export function displayLoopName(loopId: LoopId): string {
  return LOOP_DISPLAY[loopId];
}

export function displayLoopUpper(loopId: LoopId): string {
  return LOOP_DISPLAY[loopId].toUpperCase();
}

const MOTIF_DISPLAY: Record<MotifId, string> = {
  compass: 'Compass',
  mirror: 'Mirror',
  blocks: 'Blocks',
  spiral: 'Spiral',
  feather: 'Feather',
  burst: 'Radiant Burst',
  waves: 'Waves',
  pyramid: 'Pyramid',
  tear: 'Water Drop',
  brick: 'Brick Stack',
  sprout: 'Sprout',
};

export function displayMotifName(motifId: MotifId): string {
  return MOTIF_DISPLAY[motifId];
}

export function displayMotifUpper(motifId: MotifId): string {
  return MOTIF_DISPLAY[motifId].toUpperCase();
}

const TONE_DISPLAY: Record<ToneState, string> = {
  rising: 'Rising',
  steady: 'Steady',
  softening: 'Softening',
};

/** Echo Signature card tone label — prepends "- " per §12.8 + §12.11. */
export function toneSignatureLabel(tone: ToneState): string {
  return `- ${TONE_DISPLAY[tone]}`;
}

export const BUILDING_HISTORY = 'Building history';

/**
 * rr-1.1 Echo Signature card trend label. A null trend is the first-observed
 * display state, "Building history" (handoff V1.1 §7) — never a fourth trend.
 */
export function trendSignatureLabel(trend: ToneState | null): string {
  return trend === null ? `- ${BUILDING_HISTORY}` : toneSignatureLabel(trend);
}

/** Echo Map overlay tone label — bare title-case per §12.9 + §12.11. */
export function toneMapLabel(tone: ToneState): string {
  return TONE_DISPLAY[tone];
}

/** rr-1.1 Echo Map trend label: bare trend, or Building history for null. */
export function trendMapLabel(trend: ToneState | null): string {
  return trend === null ? BUILDING_HISTORY : toneMapLabel(trend);
}

/** Echo Map overlay intensity label — uppercase + " INTENSITY" per §12.9. */
export function intensityMapLabel(
  label: IntensityLabel | 'low' | 'medium' | 'high',
): string {
  return `${label.toUpperCase()} INTENSITY`;
}

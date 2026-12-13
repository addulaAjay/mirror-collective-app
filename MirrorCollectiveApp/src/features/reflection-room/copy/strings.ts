/**
 * Canonical English copy for Reflection Room V1.
 *
 * Source of truth: Figma Dev-Master (xn6MdQV0gGGeedaFtHWWCo, Reflection Room
 * page 7128:1706). Where Figma has no frame, the handoff
 * (03_UI_DEVELOPER_HANDOFF.md §12, V1.1 handoff) fills the gap.
 *
 * RULES:
 *  - Match exactly, including em-dashes, apostrophes, and punctuation.
 *  - Do not paraphrase or adjust tone.
 *  - When the handoff and Figma diverge, Figma wins (Product, 2026-12-13);
 *    strings not yet moved over are tracked in
 *    docs/reflection-room-v1_1/FIGMA_VS_HANDOFF.md.
 *  - Figma double spaces are normalised to one; Figma line separators
 *    become `\n`.
 *  - Em-dashes are real `—` characters; curly apostrophes are `’`.
 *  - Backend snake_case IDs are converted to display labels via DISPLAY_*
 *    maps below — never hardcode display labels at call sites.
 */

import type { IntensityLabel, LoopId, MotifId, ToneState } from '../types/ids';

// ---------------------------------------------------------------------------
// Landing info overlay — opened only from the info icon (user story).
// Dev-Master "Welcome to RR1" 7128:9701 and "Welcome to RR 3" 7128:9679.
// ---------------------------------------------------------------------------

export interface LandingInfoPage {
  title: string;
  /** Cormorant italic line under the title (page 1 only). */
  subtitle?: string;
  body: string;
  /** Inter italic paragraph after the body (page 2 only). */
  note?: string;
  tagline: string;
}

export const LANDING_INFO_PAGES: readonly LandingInfoPage[] = [
  {
    title: 'WELCOME TO\nREFLECTION ROOM',
    subtitle: 'A quick check-in with yourself.',
    body: 'You’ll answer four simple questions about how you’re arriving today. The Mirror turns those answers into a reflection of your current state, then helps you see the emotional patterns that may be shaping how you feel, think, or react.',
    tagline: 'Change starts here.',
  },
  {
    title: 'ONE SMALL STEP,\nEVERY DAY',
    body: 'From there, you can explore what’s showing up, see which patterns have the strongest pull right now, and take a two-minute Mirror Moment to help you pause, reset, and choose what comes next.',
    note: 'It’s not a test, and there are no right answers. It’s a snapshot of this moment — designed to help you notice yourself before autopilot takes over.',
    tagline: 'See it. Shift it.',
  },
];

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
  // Figma 7128:3829 breaks after each of the first two sentences.
  body: 'Where awareness turns into real change.\nSmall moments. Real change. Over time.\nA quick reflection helps you access the space you need right now.',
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
  // Dev-Master 7959:2267 "Info for Motif".
  infoOverlay: {
    header: 'WHAT’S NEXT?',
    wide: true,
    star: true,
    body: 'Your motif reflects how you arrived. Your Echo Signature shows what may be moving underneath it.\n\nThe Echo Signature takes the reflection one step deeper by showing the emotional patterns that are most active right now — what may be rising, steady, or beginning to soften.',
  },
  /**
   * Second paragraph under the server's `why_text` tagline (Figma 7128:6081).
   * App-local until Product supplies the other motifs; a motif without an
   * entry shows the tagline only.
   */
  description: {
    spiral:
      'Spiral suggests you may be working through change, growth, or something you’re still integrating.',
  } as Partial<Record<MotifId, string>>,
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
  // Dev-Master 7128:10394 and 7128:10402 (both labelled "Info for echo map").
  infoOverlay1: {
    header: 'WHAT IS THE ECHO SIGNATURE?',
    headerDisplay: 'WHAT IS THE\nECHO SIGNATURE?',
    body: 'Echo Signature is a distilled snapshot of your emotional and reflective patterns capturing how you feel, respond, and process experiences over time.\nBy making your tone visible, your Echo Signature becomes a guide for more intentional reflection',
    footer:
      'Capture how you feel, respond, and process experiences over time—not just what you say',
  },
  infoOverlay2: {
    header: 'HOW TO READ ECHO SIGNATURE',
    headerDisplay: 'HOW TO READ\nECHO SIGNATURE',
    body: 'Color and motion will help you read these patterns intuitively:',
    // Figma colours the trend word only (rising amber, softening aqua,
    // steady lavender) — the same colours the cards use.
    list: [
      {
        lead: 'Amber',
        trend: 'rising',
        bullet: true,
        text: '▲ Rising — energy building and asking for attention',
      },
      {
        lead: 'Aqua',
        trend: 'softening',
        bullet: true,
        text: '▼ Softening — emotions or experiences settling and integrating',
      },
      {
        lead: 'Lavender',
        trend: 'steady',
        bullet: true,
        text: '≈ Steady — a balanced or resting state',
      },
    ],
  },
  subhead: 'Recognize and implement any changes in your life.',
  loadingHeader: 'YOUR ECHO SIGNATURE IS LOADING...',
  loadingBody: 'Your reflection is taking shape.',
  // Figma 7128:7806: the quiz tuning paragraph, reused.
  loadingDetail: QUIZ_TUNING.body,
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
  // Echo Map and Mirror Moment (no Figma frame): the handoff line.
  noActiveBody: 'No strong patterns to show from your recent reflections.',
  // Echo Signature none-found, Figma 7128:7137 (Figma wins, Product
  // 2026-12-13; FIGMA_VS_HANDOFF #15). The only calm claim allowed.
  noneFoundBody: 'All quiet for now.',
  goHome: 'GO HOME',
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
  refreshFailed: 'We couldn’t refresh your Echo Map.',
  tapOverlayContinue: 'click anywhere to continue',
  loadingHeader: 'YOUR ECHO MAP IS LOADING...',
  errorHeader: 'RESULTS NOT AVAILABLE',
  errorBody: 'We couldn’t load your Echo Map right now.',
  updateMyMirror: 'Update My Mirror',
  tuneSignature: 'Tune Signature',
  continueToMirrorMoment: 'Continue to Mirror Moment',
  // Dev-Master 7128:2361 verbatim (Figma takes precedence, 2026-12-13).
  infoOverlay1: {
    header: 'WHAT IS THE ECHO MAP?',
    headerDisplay: 'WHAT IS THE\nECHO MAP?',
    body: 'The Echo Map shows how your inner patterns move over time — stress, clarity, grief, confidence, pressure. The closer a pattern is to you, the more it’s influencing your mood, energy, and decisions right now. As it softens, it moves outward.\n\nThis isn’t a score. It’s awareness — made visible.',
    footer:
      'If you can see the pattern, you can change it. If you can’t, it quietly runs the show.',
  },
  infoOverlay2: {
    header: 'HOW TO READ YOUR ECHO MAP',
    headerDisplay: 'HOW TO READ\nYOUR ECHO MAP',
    // Dev-Master 7128:2369 verbatim: bulleted list with SemiBold leads,
    // blank line apart; three-line footer.
    subhead: 'Distance = influence',
    listMarkers: true,
    list: [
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
    ],
    footer:
      'Patterns move as you do.\nSmall shifts add up.\nThis map isn’t you — it reflects what you’re working through.',
  },
  // Dev-Master 7961:2328 "Info for echo map 3".
  infoOverlay3: {
    header: 'WHAT IS INTENSITY?',
    wide: true,
    star: true,
    subhead:
      'Intensity reflects how strongly a pattern is showing up right now.',
    // Figma 7961:2328: tight bulleted list with SemiBold leads.
    listMarkers: true,
    compactList: true,
    list: [
      {
        lead: 'High:',
        text: 'This pattern has a stronger pull on how you may be feeling, thinking, or reacting.',
      },
      {
        lead: 'Medium:',
        text: 'The pattern is present and influencing you, but it isn’t dominating the moment.',
      },
      {
        lead: 'Low:',
        text: 'The pattern is quieter or beginning to have less influence.',
      },
    ],
    footerTight: true,
    footer:
      'Intensity is not a score or measure of how “good” or “bad” you’re doing. It simply helps you notice what may deserve your attention right now. Echo map isn’t you — it reflects what you’re working through.',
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
  // Practice overlay, Dev-Master 7128:8861 verbatim (Figma wins, Product
  // 2026-12-13). The title under it is the chosen option's action label.
  practiceHeader: 'TWO MINUTE PRACTICE',
  practiceLoading: 'Finding your practice…',
  done: 'DONE',
  saving: 'Saving…',
  completeFailed: 'We couldn’t save your practice. Tap Done to try again.',
  // Practice Complete, Dev-Master 7128:8153 verbatim (trailing space after
  // the first sentence dropped; the line separator kept as a line break).
  completeHeader: 'PRACTICE COMPLETE',
  completeBody:
    'Nice. You noticed it. You shifted it.\nThe more you notice, the easier it gets to choose differently.',
  goToReflectionRoom: 'GO TO REFLECTION ROOM',
  // Dev-Master 7128:8835 verbatim (line separators kept as line breaks).
  infoOverlay1: {
    header: 'WHAT IS A MIRROR MOMENT?',
    star: true,
    body: 'A Mirror Moment is a 2-minute reset that turns awareness into action.\nAfter you see your patterns, this is where you shift them.\nYou’ll use breath, focus, and simple prompts to interrupt stress, emotion, or autopilot — and respond with intention instead of reacting.\n\nSmall moments like this are what create real change.',
  },
  infoOverlay2: {
    header: 'WHEN SHOULD I USE IT?',
    headerDisplay: 'WHEN SHOULD I\nUSE IT?',
    // Dev-Master 7128:8843: star, then a tight bulleted list.
    star: true,
    listMarkers: true,
    compactList: true,
    list: [
      { text: 'When you feel overwhelmed or emotionally tight' },
      { text: 'Before a hard conversation' },
      { text: 'When your thoughts are spiraling' },
      { text: 'When you want to reset without overthinking' },
    ],
  },
  // Dev-Master 7128:8853 verbatim.
  infoOverlay3: {
    header: 'WHAT HAPPENS AFTER?',
    star: true,
    body: 'Each Mirror Moment gently updates your Reflection Room — helping you see what’s shifting over time, not just how you feel right now.',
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

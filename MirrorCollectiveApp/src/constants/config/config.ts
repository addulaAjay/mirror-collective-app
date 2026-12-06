// Production API gateway (production stage → production APNs). Release builds —
// including TestFlight and the App Store — ALWAYS talk to this host so a
// production push token never gets registered against a sandbox/staging
// backend (and vice-versa). See docs/SOUL_PINGS_PRD.md / iOS APNs notes.
const PROD_HOST = 'https://ct3onxgeol.execute-api.us-east-1.amazonaws.com';

// Debug-only override for local / staging work (e.g. MIRROR_API_BASE_URL set in
// a .env consumed at build time). Ignored in release builds on purpose.
const HOST_OVERRIDE =
  process.env.MIRROR_API_BASE_URL || process.env.API_BASE_URL;

// __DEV__ is false in Release/TestFlight/App Store builds, true under Metro.
const DEFAULT_HOST = __DEV__ ? HOST_OVERRIDE || PROD_HOST : PROD_HOST;

export const API_CONFIG = {
  HOST: DEFAULT_HOST,
  ENDPOINTS: {
    // Updated chat endpoint to match MirrorGPT API
    MIRROR_CHAT: '/api/mirrorgpt/chat',
    AUTH: {
      LOGIN: '/api/auth/login',
      SIGNUP: '/api/auth/register',
      VERIFY_EMAIL: '/api/auth/confirm-email',
      FORGOT_PASSWORD: '/api/auth/forgot-password',
      RESET_PASSWORD: '/api/auth/reset-password',
      RESEND_VERIFICATION_CODE: '/api/auth/resend-verification-code',
      REFRESH: '/api/auth/refresh',
    },
    QUIZ: {
      SUBMIT: '/api/mirrorgpt/quiz/submit',
      QUESTIONS: '/api/mirrorgpt/quiz/questions',
    },
    SESSION: {
      GREETING: '/api/mirrorgpt/session/greeting',
    },
    // Speech-to-text for chat voice input. Its own endpoint rather than a
    // step inside MIRROR_CHAT: that route already runs p95 25-35s against a
    // 30s API Gateway ceiling, so chaining transcription in front of it
    // would produce 504s.
    MIRRORGPT: {
      TRANSCRIBE: '/api/mirrorgpt/transcribe',
    },
    // QUIZ: {
    //   SUBMIT: '/api/quiz/submit',
    // },
    REGISTER_DEVICE: {
      REGISTER: '/api/register-device',
      UNREGISTER: '/api/unregister-device',
    },
    REFLECTION_ROOM: {
      QUIZ: '/api/reflection/quiz',
      SNAPSHOT: '/api/echo/snapshot',
      RECOMMEND_PRACTICE: '/api/echo/recommend-practice',
      PRACTICE_COMPLETE: '/api/practice/complete',
      PRACTICE_HELPFUL: '/api/practice/complete/{completion_id}/helpful',
      // rr-1.1 (handoff V1.1 §13)
      PRACTICE_FEEDBACK: '/api/practice/completions/{completion_id}/feedback',
      ROOM_OVERRIDE: '/api/me/reflection/room',
      TELEMETRY_EVENT: '/api/telemetry/event',
    },
    SOUL_PING: {
      // Report a ping as seen/opened so the backend sends a re-engagement
      // message next time instead of duplicating the same notification.
      MARK_READ: '/api/soul-pings/{ping_id}/read',
    },
  },
  TIMEOUT: 10000,
};

/**
 * Reflection Room V1 feature flag.
 * Default: true (existing screens already shipping; flag is for safe rollback).
 * Override via env: REFLECTION_ROOM_ENABLED=false
 */
export const REFLECTION_ROOM_ENABLED =
  String(process.env.REFLECTION_ROOM_ENABLED ?? 'true').toLowerCase() !==
  'false';

/**
 * Reflection Room mock-API mode. When true, the FE talks to an in-memory mock
 * client instead of the real backend.
 *
 * Default flipped to false on 2026-11-01, when the V1 backend hardening
 * (practice catalog / recommender / safety filter, reflection + practice
 * routes) deployed and the Reflection Room entry points were pointed at the
 * real screens instead of the "coming soon" placeholder. Leaving it on would
 * have meant testing in-memory fixtures while believing it was live data.
 *
 * Override via env: REFLECTION_ROOM_USE_MOCK=true to go back to fixtures.
 */
export const REFLECTION_ROOM_USE_MOCK =
  String(process.env.REFLECTION_ROOM_USE_MOCK ?? 'false').toLowerCase() ===
  'true';

/**
 * Public legal pages, opened in the device browser via Linking.openURL.
 * Hosted on the marketing site.
 */
export const LEGAL_LINKS = {
  TERMS: 'https://www.themirrorcollective.com/termsandconditions',
  PRIVACY: 'https://www.themirrorcollective.com/privacy',
} as const;

/**
 * The app's marketing version, sent to the API as `X-App-Version`.
 *
 * The server gates the `subscription_required` 403 on this: builds before the
 * alert-race fix crash when they receive it, so anything that doesn't identify
 * as new enough gets a plain error string instead
 * (see src/app/core/entitlements.py).
 *
 * MUST match MARKETING_VERSION in ios/MirrorCollectiveApp.xcodeproj. Bumping
 * one without the other is caught by appVersion.test.ts.
 */
export const APP_VERSION = '1.1.0';

export const APP_CONFIG = {
  CHAT: {
    MAX_MESSAGE_LENGTH: 1000,
    MESSAGE_DEBOUNCE_MS: 300,
    AUTO_SCROLL_DELAY_MS: 100,
  },
  ANIMATION: {
    SPLASH_DURATION_MS: 3000,
    TRANSITION_DURATION_MS: 300,
  },
};

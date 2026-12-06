/**
 * Which backend this build talks to, and which store products it sells.
 *
 * Decided by the bundle id, which Xcode bakes in per build configuration:
 *   Release  com.themirrorcollective.mirror       -> production (App Store)
 *   Beta     com.themirrorcollective.mirror.beta  -> staging (TestFlight-only app)
 *   Debug    any bundle, under Metro              -> staging
 *
 * TestFlight cannot be detected at runtime (Apple ships the exact TestFlight
 * binary to the App Store), so the beta is a separate app rather than a
 * runtime switch. A wrong pairing can't ship: ios/scripts/verify-bundle-id.sh
 * fails the build, and environment.test.ts checks the Xcode project.
 */
import * as Application from 'expo-application';

export const PROD_BUNDLE_ID = 'com.themirrorcollective.mirror';
export const BETA_BUNDLE_ID = 'com.themirrorcollective.mirror.beta';

export type Backend = 'production' | 'staging';

export const HOSTS: Readonly<Record<Backend, string>> = Object.freeze({
  // production-v2 stage: production APNs, the App Store app's purchases.
  production: 'https://ct3onxgeol.execute-api.us-east-1.amazonaws.com',
  // staging stage: its own Cognito pool, tables and media bucket.
  staging: 'https://ks0ab45kz0.execute-api.us-east-1.amazonaws.com',
});

export function backendFor(bundleId: string | null, isDev: boolean): Backend {
  if (isDev) {
    return 'staging';
  }
  // Anything but the beta app is treated as production: a failed native
  // lookup must not crash the App Store app or move its users to staging.
  return bundleId === BETA_BUNDLE_ID ? 'staging' : 'production';
}

export type ProductIds = Readonly<{
  CORE_MONTHLY: string;
  CORE_YEARLY: string;
  STORAGE_MONTHLY: string;
  STORAGE_YEARLY: string;
}>;

/**
 * Store products belong to an app, so the beta app sells its own. IDs must
 * match App Store Connect exactly and keep "storage"/"monthly"/"yearly": the
 * backend derives the tier from them (subscription_service.py).
 */
export function productIdsFor(bundleId: string | null): ProductIds {
  const prefix = bundleId === BETA_BUNDLE_ID ? BETA_BUNDLE_ID : PROD_BUNDLE_ID;
  return Object.freeze({
    CORE_MONTHLY: `${prefix}.monthly`,
    CORE_YEARLY: `${prefix}.yearly`,
    STORAGE_MONTHLY: `${prefix}.storage.monthly`,
    STORAGE_YEARLY: `${prefix}.storage.yearly`,
  });
}

export const BUNDLE_ID: string | null = Application.applicationId;
export const BACKEND: Backend = backendFor(BUNDLE_ID, __DEV__);
export const IS_BETA_APP = BUNDLE_ID === BETA_BUNDLE_ID;

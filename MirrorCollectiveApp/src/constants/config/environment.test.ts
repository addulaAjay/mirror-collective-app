/**
 * Which backend a build talks to is decided by its bundle id, which Xcode
 * bakes in per build configuration and nothing can change afterwards:
 *
 *   Release  com.themirrorcollective.mirror       -> production API
 *   Beta     com.themirrorcollective.mirror.beta  -> staging API (TestFlight only)
 *   Debug    (any bundle, under Metro)            -> staging API
 *
 * The last block reads the real Xcode project, so a configuration that drifts
 * from this mapping is a failing test, not a TestFlight build on the wrong
 * backend.
 */

import { readFileSync } from 'fs';
import { join } from 'path';

import {
  BETA_BUNDLE_ID,
  HOSTS,
  PROD_BUNDLE_ID,
  backendFor,
  productIdsFor,
} from './environment';

describe('backendFor', () => {
  it('sends the App Store bundle to production', () => {
    expect(backendFor(PROD_BUNDLE_ID, false)).toBe('production');
  });

  it('sends the beta bundle to staging', () => {
    expect(backendFor(BETA_BUNDLE_ID, false)).toBe('staging');
  });

  it('sends every development build to staging', () => {
    expect(backendFor(PROD_BUNDLE_ID, true)).toBe('staging');
    expect(backendFor(BETA_BUNDLE_ID, true)).toBe('staging');
  });

  it('falls back to production for an unknown or unreadable bundle', () => {
    // A release build must never crash or silently move users to staging
    // because a native lookup failed. The build-time check in Xcode is what
    // keeps unknown bundle ids from shipping.
    expect(backendFor(null, false)).toBe('production');
    expect(backendFor('com.example.other', false)).toBe('production');
  });
});

describe('HOSTS', () => {
  it('points at the two live API gateways', () => {
    expect(HOSTS.production).toBe(
      'https://ct3onxgeol.execute-api.us-east-1.amazonaws.com',
    );
    expect(HOSTS.staging).toBe(
      'https://ks0ab45kz0.execute-api.us-east-1.amazonaws.com',
    );
  });
});

describe('productIdsFor', () => {
  it('uses the App Store products for the production bundle', () => {
    expect(productIdsFor(PROD_BUNDLE_ID)).toEqual({
      CORE_MONTHLY: 'com.themirrorcollective.mirror.monthly',
      CORE_YEARLY: 'com.themirrorcollective.mirror.yearly',
      STORAGE_MONTHLY: 'com.themirrorcollective.mirror.storage.monthly',
      STORAGE_YEARLY: 'com.themirrorcollective.mirror.storage.yearly',
    });
  });

  it("uses the beta app's own products for the beta bundle", () => {
    expect(productIdsFor(BETA_BUNDLE_ID)).toEqual({
      CORE_MONTHLY: 'com.themirrorcollective.mirror.beta.monthly',
      CORE_YEARLY: 'com.themirrorcollective.mirror.beta.yearly',
      STORAGE_MONTHLY: 'com.themirrorcollective.mirror.beta.storage.monthly',
      STORAGE_YEARLY: 'com.themirrorcollective.mirror.beta.storage.yearly',
    });
  });

  it('keeps the words the backend derives the tier from', () => {
    // subscription_service.py: "storage" -> storage, "monthly"/"yearly" -> period
    for (const bundle of [PROD_BUNDLE_ID, BETA_BUNDLE_ID]) {
      const ids = productIdsFor(bundle);
      expect(ids.STORAGE_MONTHLY).toMatch(/storage.*monthly/);
      expect(ids.STORAGE_YEARLY).toMatch(/storage.*yearly/);
      expect(ids.CORE_MONTHLY).not.toMatch(/storage/);
      expect(ids.CORE_YEARLY).not.toMatch(/storage/);
    }
  });
});

describe('Xcode build configurations', () => {
  const pbxproj = readFileSync(
    join(
      __dirname,
      '..',
      '..',
      '..',
      'ios',
      'MirrorCollectiveApp.xcodeproj',
      'project.pbxproj',
    ),
    'utf8',
  );

  /** Bundle ids of the app target's configurations, by configuration name. */
  const bundleIdsByConfig = (): Record<string, string> => {
    const out: Record<string, string> = {};
    const blocks = pbxproj.matchAll(
      /buildSettings = \{([\s\S]*?)\n\t\t\t\};\n\t\t\tname = (\w+);/g,
    );
    for (const [, settings, name] of blocks) {
      const id = settings.match(/PRODUCT_BUNDLE_IDENTIFIER = "?([\w.]+)"?;/);
      if (id) {
        out[name] = id[1];
      }
    }
    return out;
  };

  it('builds Release as the App Store app and Beta as the beta app', () => {
    expect(bundleIdsByConfig()).toEqual({
      Debug: PROD_BUNDLE_ID,
      Release: PROD_BUNDLE_ID,
      Beta: BETA_BUNDLE_ID,
    });
  });
});

/**
 * Owner decision: every Reflection Room screen uses the same flat dark
 * background as Login / onboarding — BackgroundWrapper's default fill
 * (palette.navy.screen). The RR Figma navy-gradient / starfield frames are
 * outdated, so no RR screen may repaint the wrapper,
 * or lay a screen-level gradient / image behind its content.
 *
 * A source check, because the paint is the wrapper default: a render test of
 * each screen would need its whole data stack mocked just to read one style.
 */
import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';

const SCREENS_DIR = join(__dirname, '../../../screens/reflectionRoom');

const screenFiles = readdirSync(SCREENS_DIR).filter(f =>
  /^ReflectionRoom.*Screen\.tsx$/.test(f),
);

/** Body of a `<name>: { ... }` entry in a StyleSheet.create block. */
const styleBody = (src: string, name: string): string | undefined =>
  new RegExp(`\\n\\s+${name}: \\{([^}]*)\\}`).exec(src)?.[1];

describe('Reflection Room screens use the flat Login background', () => {
  it('covers every RR screen', () => {
    expect(screenFiles).toEqual(
      expect.arrayContaining([
        'ReflectionRoomLandingScreen.tsx',
        'ReflectionRoomQuizScreen.tsx',
        'ReflectionRoomLoadingScreen.tsx',
        'ReflectionRoomTodaysMotifScreen.tsx',
        'ReflectionRoomCoreScreen.tsx',
        'ReflectionRoomEchoSignatureScreen.tsx',
        'ReflectionRoomEchoMapScreen.tsx',
        'ReflectionRoomMirrorMomentScreen.tsx',
        'ReflectionRoomPracticeCompleteScreen.tsx',
      ]),
    );
  });

  it.each(screenFiles)('%s renders inside a default BackgroundWrapper', f => {
    const src = readFileSync(join(SCREENS_DIR, f), 'utf8');
    const wrappers = src.match(/<BackgroundWrapper\b[^>]*>/g) ?? [];

    expect(wrappers.length).toBeGreaterThan(0);
    wrappers.forEach(tag => expect(tag).not.toMatch(/variant=/));
  });

  // No RR screen has a text input, and the keyboard-dismiss
  // TouchableWithoutFeedback the wrapper adds otherwise swallowed short drags
  // on the iPhone SE: a column only ~60pt taller than the screen (quiz NEXT,
  // landing START at large text) would not scroll at all.
  it.each(screenFiles)('%s opts out of the keyboard-dismiss wrapper', f => {
    const src = readFileSync(join(SCREENS_DIR, f), 'utf8');
    const wrappers = src.match(/<BackgroundWrapper\b[^>]*>/g) ?? [];

    wrappers.forEach(tag => expect(tag).toMatch(/\bscrollable\b/));
  });

  it.each(screenFiles)('%s paints no screen-level fill of its own', f => {
    const src = readFileSync(join(SCREENS_DIR, f), 'utf8');

    expect(src).not.toMatch(/ImageBackground/);
    // The wrapper's own style and the full-screen safe-area container stay
    // unpainted (transparent at most), exactly like LoginScreen.
    ['bg', 'safe'].forEach(name => {
      const body = styleBody(src, name);
      if (body === undefined) return;
      const fill = /backgroundColor:\s*([^,\n]+)/.exec(body)?.[1]?.trim();
      if (fill !== undefined) expect(fill).toBe("'transparent'");
    });
  });
});

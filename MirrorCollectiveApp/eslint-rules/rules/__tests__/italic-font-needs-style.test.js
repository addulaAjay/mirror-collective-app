/**
 * @jest-environment node
 */
const { RuleTester } = require('eslint');

const rule = require('../italic-font-needs-style');

const tester = new RuleTester({
  parser: require.resolve('@typescript-eslint/parser'),
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
    ecmaFeatures: { jsx: true },
  },
});

const err = { messageId: 'missingStyle' };

tester.run('mc/italic-font-needs-style', rule, {
  valid: [
    // Italic font with explicit style.
    "const s = { a: { fontFamily: fontFamily.headingItalic, fontStyle: 'italic' } };",
    "const s = { a: { fontFamily: 'CormorantGaramond-Italic', fontStyle: 'italic' } };",
    // TS `as const` on the style literal (theme presets).
    "const s = { a: { fontFamily: fontFamily.bodyItalic, fontStyle: 'italic' as const } };",
    // Upright fonts are not affected.
    'const s = { a: { fontFamily: fontFamily.heading } };',
    "const s = { a: { fontFamily: 'Inter18pt-Regular' } };",
    // A spread may already carry fontStyle (e.g. semantic typography presets).
    'const s = { a: { ...typography.bodyItalic, fontFamily: fontFamily.bodyItalic } };',
    // Dynamic values can't be checked statically.
    'const s = { a: { fontFamily: pickFont() } };',
  ],
  invalid: [
    {
      code: 'const s = { a: { fontFamily: fontFamily.headingItalic, fontSize: 20 } };',
      errors: [err],
      output:
        "const s = { a: { fontFamily: fontFamily.headingItalic, fontStyle: 'italic', fontSize: 20 } };",
    },
    {
      code: "const s = { a: { fontFamily: 'CormorantGaramond-Italic' } };",
      errors: [err],
      output:
        "const s = { a: { fontFamily: 'CormorantGaramond-Italic', fontStyle: 'italic' } };",
    },
    {
      code: 'const s = { a: { fontFamily: fontFamily.headingLightItalic } };',
      errors: [err],
      output:
        "const s = { a: { fontFamily: fontFamily.headingLightItalic, fontStyle: 'italic' } };",
    },
    {
      // Explicit non-italic style is reported but not auto-fixed (needs a human).
      code: "const s = { a: { fontFamily: fontFamily.bodyItalic, fontStyle: 'normal' } };",
      errors: [err],
      output: null,
    },
    {
      // Multi-line style keeps indentation.
      code: 'const s = {\n  a: {\n    fontFamily: fontFamily.bodyItalic,\n    color: c,\n  },\n};',
      errors: [err],
      output:
        "const s = {\n  a: {\n    fontFamily: fontFamily.bodyItalic,\n    fontStyle: 'italic',\n    color: c,\n  },\n};",
    },
  ],
});

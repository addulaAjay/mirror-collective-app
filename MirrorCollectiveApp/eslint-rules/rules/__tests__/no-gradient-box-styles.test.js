/**
 * @jest-environment node
 */
const { RuleTester } = require('eslint');

const rule = require('../no-gradient-box-styles');

const tester = new RuleTester({
  parser: require.resolve('@typescript-eslint/parser'),
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
    ecmaFeatures: { jsx: true },
  },
});

const IMPORT = "import LinearGradient from 'react-native-linear-gradient';\n";
const err = prop => ({
  messageId: 'banned',
  data: { prop, name: 'LinearGradient' },
});

tester.run('mc/no-gradient-box-styles', rule, {
  valid: [
    // Safe pattern: gradient as background layer, box styles on the wrapper.
    IMPORT +
      'const A = () => <View style={styles.chip}><LinearGradient colors={c} style={StyleSheet.absoluteFill} /></View>;\n' +
      'const styles = StyleSheet.create({ chip: { borderWidth: 1, padding: 8 } });',
    // Radius / size on the gradient are fine.
    IMPORT +
      'const A = () => <LinearGradient colors={c} style={{ borderRadius: 12, width: 10 }} />;',
    // A different component named LinearGradient-like is ignored unless imported from the lib.
    "import G from 'other-lib';\nconst A = () => <G style={{ borderWidth: 1 }} />;",
  ],
  invalid: [
    {
      // The Reflection Room quiz chip that shipped with a double border.
      code:
        IMPORT +
        'const A = ({ s }) => <LinearGradient colors={c} style={[styles.chip, s && styles.sel]} />;\n' +
        'const styles = StyleSheet.create({ chip: { borderWidth: 0.25, paddingHorizontal: 8 }, sel: { borderColor: "x" } });',
      errors: [
        err('borderWidth'),
        err('paddingHorizontal'),
        err('borderColor'),
      ],
    },
    {
      code:
        IMPORT +
        'const A = () => <LinearGradient colors={c} style={{ paddingVertical: 4 }} />;',
      errors: [err('paddingVertical')],
    },
    {
      code:
        IMPORT +
        'const A = ({ on }) => <LinearGradient colors={c} style={on ? { borderTopWidth: 1 } : null} />;',
      errors: [err('borderTopWidth')],
    },
    {
      // Renamed default import.
      code:
        "import Grad from 'react-native-linear-gradient';\n" +
        'const A = () => <Grad colors={c} style={{ padding: 2 }} />;',
      errors: [
        { messageId: 'banned', data: { prop: 'padding', name: 'Grad' } },
      ],
    },
  ],
});

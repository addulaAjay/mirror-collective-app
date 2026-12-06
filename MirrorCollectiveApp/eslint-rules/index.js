/**
 * eslint-plugin-mc — local rules that encode known Figma → React Native
 * render pitfalls. Each rule maps to an entry in
 * .claude/skills/figma-to-rn/references/pitfalls.md. When a new pitfall is
 * found on device, add it there AND, if it is statically detectable, here.
 */

module.exports = {
  rules: {
    'no-gradient-box-styles': require('./rules/no-gradient-box-styles'),
    'italic-font-needs-style': require('./rules/italic-font-needs-style'),
  },
};

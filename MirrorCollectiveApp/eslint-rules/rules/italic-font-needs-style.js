/**
 * mc/italic-font-needs-style — pitfall P6.
 *
 * On iOS (New Architecture), a style that names an italic PostScript font
 * (e.g. 'CormorantGaramond-Italic', fontFamily.bodyItalic) but leaves
 * fontStyle unset renders the upright face of that family. Seen on device
 * for the Reflection Room quiz footer (2026-12-06).
 *
 * Flags object literals whose `fontFamily` is an italic font (a string
 * containing "Italic", or a member expression whose property name ends in
 * "Italic") and that do not set `fontStyle: 'italic'`. Objects with a
 * spread are skipped (a typography preset may already carry fontStyle).
 * Auto-fix inserts `fontStyle: 'italic'` right after `fontFamily`.
 */

const ITALIC = /Italic/;

function keyName(prop) {
  if (prop.type !== 'Property' || prop.computed) return null;
  if (prop.key.type === 'Identifier') return prop.key.name;
  if (prop.key.type === 'Literal') return String(prop.key.value);
  return null;
}

// `'italic' as const` / `satisfies` wrappers around the literal.
function unwrap(value) {
  let v = value;
  while (
    v &&
    (v.type === 'TSAsExpression' || v.type === 'TSSatisfiesExpression')
  ) {
    v = v.expression;
  }
  return v;
}

function isItalicFont(raw) {
  const value = unwrap(raw);
  if (value.type === 'Literal' && typeof value.value === 'string') {
    return ITALIC.test(value.value);
  }
  if (value.type === 'TemplateLiteral' && value.expressions.length === 0) {
    return ITALIC.test(value.quasis[0].value.cooked);
  }
  if (value.type === 'MemberExpression' && !value.computed) {
    return /Italic$/.test(value.property.name);
  }
  return false;
}

module.exports = {
  meta: {
    type: 'problem',
    fixable: 'code',
    docs: {
      description:
        "Italic fontFamily needs fontStyle: 'italic' or iOS renders it upright (pitfall P6)",
    },
    messages: {
      missingStyle:
        "Italic font needs fontStyle: 'italic' — iOS draws it upright otherwise (figma-to-rn pitfall P6).",
    },
    schema: [],
  },

  create(context) {
    const sourceCode = context.getSourceCode();

    return {
      ObjectExpression(node) {
        if (node.properties.some(p => p.type === 'SpreadElement')) return;
        const family = node.properties.find(p => keyName(p) === 'fontFamily');
        if (!family || !isItalicFont(family.value)) return;

        const style = node.properties.find(p => keyName(p) === 'fontStyle');
        const styleValue = style && unwrap(style.value);
        if (
          styleValue &&
          styleValue.type === 'Literal' &&
          styleValue.value === 'italic'
        ) {
          return;
        }

        context.report({
          node: family,
          messageId: 'missingStyle',
          fix: style
            ? null
            : fixer => {
                const multiline = node.loc.start.line !== node.loc.end.line;
                if (!multiline) {
                  return fixer.insertTextAfter(family, ", fontStyle: 'italic'");
                }
                const indent = ' '.repeat(family.loc.start.column);
                const after = sourceCode.getTokenAfter(family);
                const target = after && after.value === ',' ? after : family;
                const prefix = target === family ? ',' : '';
                return fixer.insertTextAfter(
                  target,
                  `${prefix}\n${indent}fontStyle: 'italic',`,
                );
              },
        });
      },
    };
  },
};

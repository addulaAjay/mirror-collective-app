/**
 * mc/no-gradient-box-styles
 *
 * Pitfall P1 (see .claude/skills/figma-to-rn/references/pitfalls.md):
 * `react-native-linear-gradient` is a legacy view manager rendered through the
 * New Architecture interop layer. Border and padding styles applied to it are
 * double-applied — the border is drawn twice (outer box + padding box) and
 * children are pushed down by the padding twice (clipped text).
 *
 * Safe pattern: put border / padding / radius on a plain View or Pressable and
 * render the gradient as a background-only layer:
 *
 *   <Pressable style={styles.chip}>
 *     <LinearGradient colors={…} style={StyleSheet.absoluteFill} pointerEvents="none" />
 *     <Text>…</Text>
 *   </Pressable>
 *
 * Resolves: inline objects, arrays, `cond && x`, `a ? x : y`, and
 * `styles.foo` where `styles = StyleSheet.create({...})` in the same file.
 */

const BANNED =
  /^(border(Top|Bottom|Left|Right|Start|End)?(Width|Color)|borderWidth|borderColor|borderStyle|padding(Top|Bottom|Left|Right|Start|End|Horizontal|Vertical)?)$/;

function propName(prop) {
  if (prop.type !== 'Property') return null;
  if (prop.key.type === 'Identifier') return prop.key.name;
  if (prop.key.type === 'Literal') return String(prop.key.value);
  return null;
}

module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow border/padding styles on LinearGradient (double-rendered under the New Architecture)',
    },
    schema: [],
    messages: {
      banned:
        "'{{prop}}' on <{{name}}> renders twice under the New Architecture (double border / clipped content). " +
        'Move border & padding to a wrapping View/Pressable and render the gradient with style={StyleSheet.absoluteFill}. ' +
        'See .claude/skills/figma-to-rn/references/pitfalls.md#p1',
    },
  },

  create(context) {
    const gradientNames = new Set();
    const styleSheets = new Map(); // varName -> Map(key -> ObjectExpression)

    function collectSheet(declarator) {
      const init = declarator.init;
      if (
        !init ||
        init.type !== 'CallExpression' ||
        init.callee.type !== 'MemberExpression' ||
        init.callee.object.name !== 'StyleSheet' ||
        init.callee.property.name !== 'create' ||
        !init.arguments[0] ||
        init.arguments[0].type !== 'ObjectExpression' ||
        declarator.id.type !== 'Identifier'
      ) {
        return;
      }
      const entries = new Map();
      for (const p of init.arguments[0].properties) {
        const name = propName(p);
        if (name && p.value.type === 'ObjectExpression')
          entries.set(name, p.value);
      }
      styleSheets.set(declarator.id.name, entries);
    }

    // Returns [{prop, node}] for banned props reachable from a style expression.
    function bannedIn(expr, depth = 0) {
      if (!expr || depth > 6) return [];
      switch (expr.type) {
        case 'ObjectExpression':
          return expr.properties
            .map(p => ({ prop: propName(p), node: p }))
            .filter(x => x.prop && BANNED.test(x.prop));
        case 'ArrayExpression':
          return expr.elements.flatMap(e => bannedIn(e, depth + 1));
        case 'LogicalExpression':
          return bannedIn(expr.right, depth + 1);
        case 'ConditionalExpression':
          return [
            ...bannedIn(expr.consequent, depth + 1),
            ...bannedIn(expr.alternate, depth + 1),
          ];
        case 'MemberExpression': {
          if (expr.object.type !== 'Identifier') return [];
          const sheet = styleSheets.get(expr.object.name);
          const key = expr.computed ? expr.property.value : expr.property.name;
          const obj = sheet && sheet.get(key);
          return obj ? bannedIn(obj, depth + 1) : [];
        }
        default:
          return [];
      }
    }

    const pending = [];

    return {
      ImportDeclaration(node) {
        if (node.source.value !== 'react-native-linear-gradient') return;
        for (const s of node.specifiers) gradientNames.add(s.local.name);
      },
      VariableDeclarator: collectSheet,
      JSXOpeningElement(node) {
        if (node.name.type !== 'JSXIdentifier') return;
        pending.push(node);
      },
      'Program:exit'() {
        // StyleSheet.create usually sits below the component, so resolve last.
        for (const node of pending) {
          if (!gradientNames.has(node.name.name)) continue;
          const styleAttr = node.attributes.find(
            a => a.type === 'JSXAttribute' && a.name.name === 'style',
          );
          if (
            !styleAttr ||
            !styleAttr.value ||
            styleAttr.value.type !== 'JSXExpressionContainer'
          ) {
            continue;
          }
          const seen = new Set();
          for (const hit of bannedIn(styleAttr.value.expression)) {
            if (seen.has(hit.prop)) continue;
            seen.add(hit.prop);
            context.report({
              node: styleAttr,
              messageId: 'banned',
              data: { prop: hit.prop, name: node.name.name },
            });
          }
        }
      },
    };
  },
};

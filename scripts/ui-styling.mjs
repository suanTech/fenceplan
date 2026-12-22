import { readFileSync } from 'node:fs';
import { relative, sep } from 'node:path';
import { findVariable, getStaticValue } from '@eslint-community/eslint-utils';
import { __unstable__loadDesignSystem } from 'tailwindcss';
import css from 'known-css-properties';
import { stylesheet } from './stylesheets.mjs';

// Use the same Tailwind version and theme as the UI, including arbitrary values and variants.
const theme = readFileSync(new URL(import.meta.resolve('tailwindcss/theme.css')), 'utf8');
const design = await __unstable__loadDesignSystem(theme);
const cssProperties = new Set(css.all);
function hasUtilityVariant(list, node, tokens, binding, value) {
  if (
    list.type !== 'ArrayExpression' ||
    /(?:labels|messages|instructions|captions|descriptions)$/i.test(binding) ||
    tokens.length < 2 ||
    !/^[a-z][\w-]*$/.test(tokens[0]) ||
    !design.candidatesToCss(tokens.slice(1)).every(Boolean)
  )
    return false;
  // Infer variants from a shared class and different utility suffixes outside copy fields.
  return list.elements.some((item) => {
    if (!item || item === node) return false;
    const sibling = value(item);
    if (typeof sibling !== 'string') return false;
    const other = sibling.trim().split(/\s+/);
    return (
      other[0] === tokens[0] &&
      other.some((token) => !tokens.includes(token)) &&
      design.candidatesToCss(other.slice(1)).every(Boolean)
    );
  });
}
function hasUtility(text, node, value) {
  const tokens = text.trim().split(/\s+/);
  const utilities = tokens.filter((token) => token && design.candidatesToCss([token])[0]);
  // Class lists can combine project-specific names and utilities. Keep prose such as
  // "The sticky summary" valid when an ordinary word happens to be a utility.
  const list = node.parent.type === 'ArrayExpression' ? node.parent : node;
  const binding = list.parent.id?.name ?? list.parent.key?.name;
  const classList =
    (/(?:layout|classes|classNames?|utilities|styles?|variants?|tokens)$/i.test(binding) ||
      (list.type === 'ArrayExpression' && tokens.some((token) => /[a-z][A-Z_-]/.test(token)))) &&
    tokens.every((token) => /^[a-z][\w-]*$/.test(token));
  return (
    utilities.length > 1 ||
    (utilities.length > 0 &&
      (classList || hasUtilityVariant(list, node, tokens, binding, value))) ||
    utilities.some((token) => tokens.length === 1 || /[-:[!]/.test(token))
  );
}

function stylingProp(name) {
  return (
    /^(?:class(?:names?|list|es)?|styles?|csstext)$/i.test(name) ||
    /(?:Class(?:Names?|List|es)?|Styles?|-(?:class|style)(?:-name)?)$/.test(name)
  );
}
const paint =
  /^(?:fill|stroke|stroke-width|strokeWidth|(?:fill|stroke)(?:-opacity|Opacity)|opacity|font-size|font-family|color|stroke-linecap|stroke-linejoin|stroke-dasharray|stop-color|stop-opacity|stopColor|stopOpacity|flood-color|flood-opacity|lighting-color|fill-rule|clip-rule|paint-order|vector-effect|color-interpolation)$/;
const domStyles = new Set([
  'styleSheets',
  'adoptedStyleSheets',
  'insertRule',
  'deleteRule',
  'addRule',
  'setProperty',
  'removeProperty',
  'attributeStyleMap',
]);

export default {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      styling: 'Keep {{kind}} inside src/lib/ui.',
      spread: 'Pass explicit props outside src/lib/ui so class and style cannot be forwarded.',
      utility: 'Keep Tailwind utilities inside src/lib/ui.',
    },
  },
  create(context) {
    const file = relative(context.cwd, context.filename).split(sep).join('/');
    const report = (node, kind) => context.report({ node, messageId: 'styling', data: { kind } });
    function value(node) {
      if (!node) return;
      return getStaticValue(node, context.sourceCode.getScope(node))?.value;
    }
    function key(node) {
      const property = node.property ?? node.key;
      return node.computed ? value(property) : (property?.name ?? property?.value);
    }
    function checkImport(node, source) {
      if (typeof source !== 'string' || (!stylesheet.test(source) && source !== 'tailwindcss'))
        return;
      if (
        file === 'src/routes/+layout.svelte' &&
        node.type === 'ImportDeclaration' &&
        !node.specifiers.length &&
        ['../lib/ui/theme.css', '$lib/ui/theme.css'].includes(source)
      )
        return;
      report(node, 'stylesheet imports');
    }
    function isStylesheet(rel) {
      return typeof rel === 'string' && rel.toLowerCase().split(/\s+/).includes('stylesheet');
    }
    function hasKeyframes(node, seen = new Set()) {
      if (!node || seen.has(node)) return false;
      seen.add(node);
      if (node.type === 'Identifier') {
        const variable = findVariable(context.sourceCode.getScope(node), node);
        const def = variable?.defs[0];
        return def?.parent?.kind === 'const' && hasKeyframes(def.node.init, seen);
      }
      if (['TSAsExpression', 'TSSatisfiesExpression'].includes(node.type))
        return hasKeyframes(node.expression, seen);
      if (node?.type === 'ArrayExpression')
        return node.elements.some((frame) => hasKeyframes(frame, seen));
      if (node?.type !== 'ObjectExpression') return false;
      return node.properties.some((prop) => {
        const name = key(prop);
        if (typeof name !== 'string') return false;
        const property = name.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase());
        return (
          cssProperties.has(property) ||
          paint.test(name) ||
          /^(?:transform|translate|rotate|scale|filter|background\w*|margin\w*|padding\w*|width|height|top|left|right|bottom|clipPath|boxShadow|border\w*|--.+)$/.test(
            name,
          )
        );
      });
    }
    function checkGlob(node, patterns) {
      for (const pattern of [patterns].flat()) {
        if (typeof pattern !== 'string' || pattern.startsWith('!')) continue;
        const extensions = pattern.match(/\.\{([^}]+)\}$/)?.[1];
        if (extensions) {
          for (const ext of extensions.split(',')) checkImport(node, '.' + ext);
        } else checkImport(node, pattern);
      }
    }
    function checkText(node, text) {
      if (typeof text !== 'string') return;
      if (hasUtility(text, node, value)) context.report({ node, messageId: 'utility' });
      if (/<(?:style\b|[^>]+\s(?:class|style)\s*=)/i.test(text)) report(node, 'styled HTML');
    }
    function attribute(node) {
      const name = node.key.name;
      if (name.startsWith('--') || stylingProp(name) || paint.test(name))
        report(node, 'styling attributes');
      if (
        name === 'rel' &&
        isStylesheet(
          node.type === 'SvelteShorthandAttribute'
            ? value(node.value)
            : (node.value?.[0]?.value ?? value(node.value?.[0]?.expression)),
        )
      )
        report(node, 'stylesheet links');
    }
    return {
      SvelteStyleElement(node) {
        report(node, 'style blocks');
      },
      SvelteStyleDirective(node) {
        report(node, 'style directives');
      },
      SvelteAttribute: attribute,
      SvelteShorthandAttribute: attribute,
      SvelteDirective(node) {
        if (node.kind === 'Class' || node.kind === 'Style') report(node, 'styling directives');
      },
      SvelteSpreadAttribute(node) {
        // Static object keys are checked by Property below.
        if (
          node.argument.type !== 'ObjectExpression' ||
          node.argument.properties.some(
            (p) => p.type === 'SpreadElement' || (p.computed && value(p.key) === undefined),
          )
        )
          context.report({ node, messageId: 'spread' });
      },
      ImportDeclaration(node) {
        checkImport(node, node.source.value);
      },
      ExportAllDeclaration(node) {
        checkImport(node, node.source.value);
      },
      ImportExpression(node) {
        const source = node.source;
        checkImport(node, value(source) ?? source.quasis?.at(-1)?.value.cooked);
      },
      ExportNamedDeclaration(node) {
        checkImport(node, node.source?.value);
        for (const declaration of node.declaration?.declarations ?? []) {
          if (stylingProp(declaration.id.name)) report(declaration, 'class and style props');
        }
      },
      JSXAttribute(node) {
        if (stylingProp(node.name.name) || paint.test(node.name.name))
          report(node, 'styling attributes');
      },
      Property(node) {
        if (
          key(node) === 'css' &&
          node.parent.type === 'ObjectExpression' &&
          (['ArrowFunctionExpression', 'FunctionExpression'].includes(node.value.type) ||
            node.parent.properties.some((p) =>
              ['duration', 'delay', 'easing', 'tick'].includes(key(p)),
            ))
        )
          report(node, 'transition CSS');
        const spread = node.parent.parent;
        if (
          ['SvelteSpreadAttribute', 'JSXSpreadAttribute'].includes(spread?.type) &&
          (paint.test(key(node)) || (key(node) === 'rel' && isStylesheet(value(node.value))))
        )
          report(node, 'spread styling attributes');
        if (stylingProp(key(node))) report(node, 'class and style props');
      },
      MemberExpression(node) {
        const name = key(node);
        if (domStyles.has(name) || stylingProp(name)) report(node, 'programmatic styling');
      },
      NewExpression(node) {
        if (node.callee.name === 'KeyframeEffect' || node.callee.name === 'CSSStyleSheet')
          report(node, 'CSS and DOM animations');
      },
      CallExpression(node) {
        const callee = node.callee;
        const name = callee.type === 'Identifier' ? callee.name : key(callee);
        if (callee.type === 'MemberExpression') {
          if (
            ['glob', 'globEager'].includes(name) &&
            callee.object.type === 'MetaProperty' &&
            callee.object.meta.name === 'import'
          ) {
            checkGlob(node, value(node.arguments[0]));
          }
          if (name === 'animate') {
            const receiver = callee.object;
            const frames = node.arguments[0];
            const target = receiver.type === 'MemberExpression' ? receiver.object : receiver;
            if (target.name === 'document' || hasKeyframes(frames)) report(node, 'DOM animations');
          }
        }
        if (
          ![
            'require',
            'createElement',
            'setAttribute',
            'setAttributeNS',
            'toggleAttribute',
            'removeAttribute',
          ].includes(name)
        )
          return;
        const first = value(node.arguments[0]);
        if (name === 'require') return checkImport(node, first);
        if (name === 'createElement') {
          if (first === 'style') report(node, 'style elements');
          return;
        }
        const attr = name === 'setAttributeNS' ? value(node.arguments[1]) : first;
        if (stylingProp(attr) || paint.test(attr)) report(node, 'programmatic styling');
      },
      Literal(node) {
        checkText(node, node.value);
      },
      BinaryExpression(node) {
        if (node.operator === '+') checkText(node, value(node));
      },
      TemplateLiteral(node) {
        const text = value(node);
        if (typeof text === 'string') checkText(node, text);
        else for (const part of node.quasis) checkText(part, part.value.cooked);
      },
    };
  },
};

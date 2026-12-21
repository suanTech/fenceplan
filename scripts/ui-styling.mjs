import { readFileSync } from 'node:fs';
import { relative, sep } from 'node:path';
import { getStaticValue } from '@eslint-community/eslint-utils';
import { __unstable__loadDesignSystem } from 'tailwindcss';
import { stylesheet } from './stylesheets.mjs';

// Use the same Tailwind version and theme as the UI, including arbitrary values and variants.
const theme = readFileSync(new URL(import.meta.resolve('tailwindcss/theme.css')), 'utf8');
const design = await __unstable__loadDesignSystem(theme);
function hasUtility(text) {
  const tokens = text.trim().split(/\s+/);
  const utilities = tokens.filter((token) => token && design.candidatesToCss([token])[0]);
  // A single ordinary word such as "visible" inside a sentence is weak evidence.
  return (
    utilities.length > 1 || utilities.some((token) => tokens.length === 1 || /[-:[!]/.test(token))
  );
}

function stylingProp(name) {
  return (
    /^(?:class(?:names?|list|es)?|styles?|csstext)$/i.test(name) ||
    /(?:Class(?:Names?|List|es)?|Styles?|-(?:class|style)(?:-name)?)$/.test(name)
  );
}
const paint =
  /^(?:fill|stroke|stroke-width|strokeWidth|(?:fill|stroke)(?:-opacity|Opacity)|opacity|font-size|font-family|color|stroke-linecap|stroke-linejoin|stroke-dasharray)$/;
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
    function hasKeyframes(node) {
      if (node?.type === 'ArrayExpression') return node.elements.some(hasKeyframes);
      if (node?.type !== 'ObjectExpression') return false;
      return node.properties.some((prop) => {
        const name = key(prop);
        return (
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
      if (hasUtility(text)) context.report({ node, messageId: 'utility' });
      if (/<(?:style\b|[^>]+\s(?:class|style)\s*=)/i.test(text)) report(node, 'styled HTML');
    }
    function attribute(node) {
      const name = node.key.name;
      if (stylingProp(name) || paint.test(name)) report(node, 'styling attributes');
      if (
        name === 'rel' &&
        (node.value?.[0]?.value ?? value(node.value?.[0]?.expression)) === 'stylesheet'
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
        const spread = node.parent.parent;
        if (
          ['SvelteSpreadAttribute', 'JSXSpreadAttribute'].includes(spread?.type) &&
          paint.test(key(node))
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

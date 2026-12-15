import path from 'node:path';

const BARREL_FILE = /^index\.tsx?$/;

function isBarrel(filename) {
  return BARREL_FILE.test(path.basename(filename));
}

function isImportedBinding(scope, name) {
  const variable = scope.set.get(name);
  return Boolean(
    variable?.defs.some((definition) => definition.type === 'ImportBinding')
  );
}

export default {
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Disallow re-exporting symbols outside index barrels: consumers must import from the origin module.'
    },
    schema: [],
    messages: {
      reexport:
        'Re-export prohibido fuera de un index.ts(x): importa «{{name}}» desde su módulo de origen.'
    }
  },

  create(context) {
    if (isBarrel(context.filename)) return {};

    function report(node, name) {
      context.report({ node, messageId: 'reexport', data: { name } });
    }

    return {
      ExportDefaultDeclaration(node) {
        const { declaration } = node;
        if (declaration.type !== 'Identifier') return;
        const scope = context.sourceCode.getScope(node);
        if (isImportedBinding(scope, declaration.name)) {
          report(declaration, declaration.name);
        }
      },
      ExportAllDeclaration(node) {
        report(node, node.source.value);
      },
      ExportNamedDeclaration(node) {
        if (node.declaration) return;
        const scope = context.sourceCode.getScope(node);
        for (const specifier of node.specifiers) {
          const localName = specifier.local.name ?? specifier.local.value;
          if (node.source || isImportedBinding(scope, localName)) {
            report(specifier, localName);
          }
        }
      }
    };
  }
};

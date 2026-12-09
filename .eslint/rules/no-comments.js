const TOOLING_DIRECTIVES = [
  /^\s*eslint-(disable|enable)(-next-line|-line)?\b/,
  /^\s*@ts-expect-error\s+\S/,
  /^\/\s*<reference\s/
];

function isToolingDirective(comment) {
  return TOOLING_DIRECTIVES.some((pattern) => pattern.test(comment.value));
}

export default {
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Disallow code comments: express intent through names, functions, constants or types.'
    },
    schema: [],
    messages: {
      comment:
        'Comentario prohibido (constitución, anti-patrón 16). Expresa la intención con nombres, funciones, constantes o tipos.'
    }
  },

  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          if (!isToolingDirective(comment)) {
            context.report({ loc: comment.loc, messageId: 'comment' });
          }
        }
      }
    };
  }
};

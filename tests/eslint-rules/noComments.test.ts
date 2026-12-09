import { RuleTester } from 'eslint';
import tseslint from 'typescript-eslint';

import noComments from '../../.eslint/rules/no-comments.js';

const ruleTester = new RuleTester({
  languageOptions: {
    parser: tseslint.parser,
    parserOptions: { ecmaFeatures: { jsx: true } }
  }
});

const COMMENT_ERROR = { messageId: 'comment' };

ruleTester.run('no-comments', noComments, {
  valid: [
    'const total = 1;',
    '// eslint-disable-next-line no-console -- prints the report\nconsole.log(1);',
    '/* eslint-disable no-console */\nconsole.log(1);',
    'const a = 1; // eslint-disable-line no-unused-vars',
    '// @ts-expect-error the fixture omits a required field\nconst b: string = 1;',
    '/// <reference types="vite/client" />',
    "const url = 'https://example.test/path';",
    'const pattern = /^https?:\\/\\//;'
  ],
  invalid: [
    {
      code: '// explains the next line\nconst a = 1;',
      errors: [COMMENT_ERROR]
    },
    {
      code: '/** Plans a reminder. */\nfunction plan() {}',
      errors: [COMMENT_ERROR]
    },
    { code: '/*\n * TODO later\n */\nconst a = 1;', errors: [COMMENT_ERROR] },
    { code: 'const a = 1; // trailing note', errors: [COMMENT_ERROR] },
    {
      code: '// @ts-expect-error\nconst b: string = 1;',
      errors: [COMMENT_ERROR]
    },
    {
      code: '// @ts-ignore because\nconst b: string = 1;',
      errors: [COMMENT_ERROR]
    },
    {
      code: 'try { run(); } catch {\n  // ignored on purpose\n}',
      errors: [COMMENT_ERROR]
    },
    {
      code: 'const view = <div>{/* hidden note */}</div>;',
      errors: [COMMENT_ERROR]
    }
  ]
});

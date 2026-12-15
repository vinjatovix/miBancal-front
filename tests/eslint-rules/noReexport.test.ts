import { RuleTester } from 'eslint';
import tseslint from 'typescript-eslint';

import noReexport from '../../.eslint/rules/no-reexport.js';

const ruleTester = new RuleTester({
  languageOptions: {
    parser: tseslint.parser,
    sourceType: 'module'
  }
});

const MODULE_FILE = 'src/services/seedLots.service.ts';
const BARREL_FILE = 'src/shared/components/Modal/index.ts';

function reexportError(name: string) {
  return { messageId: 'reexport', data: { name } };
}

ruleTester.run('no-reexport', noReexport, {
  valid: [
    {
      code: 'const PAGE_SIZE = 20;\nexport { PAGE_SIZE };',
      filename: MODULE_FILE
    },
    {
      code: 'export const PAGE_SIZE = 20;\nexport function load() {}',
      filename: MODULE_FILE
    },
    {
      code: 'function Toggle() {}\nexport default Toggle;',
      filename: MODULE_FILE
    },
    {
      code: "import { PAGE_SIZE } from './query';\nexport const limit = PAGE_SIZE;",
      filename: MODULE_FILE
    },
    {
      code: "export { default as Modal } from './Modal';\nexport * from './ConfirmModal';",
      filename: BARREL_FILE
    },
    {
      code: "import { ConfirmModal } from './ConfirmModal';\nexport { ConfirmModal };",
      filename: 'src/shared/components/Modal/index.tsx'
    }
  ],
  invalid: [
    {
      code: "import { PAGE_SIZE } from './query';\nexport { PAGE_SIZE };",
      filename: MODULE_FILE,
      errors: [reexportError('PAGE_SIZE')]
    },
    {
      code: "import type { LayoutCreateInput } from './types';\nexport type { LayoutCreateInput };",
      filename: MODULE_FILE,
      errors: [reexportError('LayoutCreateInput')]
    },
    {
      code: "import { build, PAGE_SIZE, type Request } from './query';\nexport { build, PAGE_SIZE, type Request };",
      filename: MODULE_FILE,
      errors: [
        reexportError('build'),
        reexportError('PAGE_SIZE'),
        reexportError('Request')
      ]
    },
    {
      code: "import * as query from './query';\nexport { query };",
      filename: MODULE_FILE,
      errors: [reexportError('query')]
    },
    {
      code: "export { PAGE_SIZE } from './query';",
      filename: MODULE_FILE,
      errors: [reexportError('PAGE_SIZE')]
    },
    {
      code: "export type { Request } from './query';",
      filename: MODULE_FILE,
      errors: [reexportError('Request')]
    },
    {
      code: "import Toggle from './Toggle';\nexport default Toggle;",
      filename: MODULE_FILE,
      errors: [reexportError('Toggle')]
    },
    {
      code: "export * from './query';",
      filename: MODULE_FILE,
      errors: [reexportError('./query')]
    },
    {
      code: "export * as query from './query';",
      filename: MODULE_FILE,
      errors: [reexportError('./query')]
    },
    {
      code: "export { PAGE_SIZE } from './query';",
      filename: 'src/shared/utils/reindex.ts',
      errors: [reexportError('PAGE_SIZE')]
    },
    {
      code: "export { 'a-b' as ab } from './query';",
      filename: MODULE_FILE,
      errors: [reexportError('a-b')]
    }
  ]
});

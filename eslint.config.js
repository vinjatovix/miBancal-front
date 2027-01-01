import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';
import sonarjs from 'eslint-plugin-sonarjs';
import { defineConfig, globalIgnores } from 'eslint/config';
import localRules from './.eslint/plugins/local-rules.js';

const ROLES_WITH_NATIVE_ELEMENT = [
  'article',
  'banner',
  'cell',
  'checkbox',
  'columnheader',
  'contentinfo',
  'form',
  'group',
  'heading',
  'link',
  'list',
  'listitem',
  'main',
  'navigation',
  'region',
  'row',
  'rowheader',
  'table',
  'textbox'
];

const NATIVE_ROLE_PATTERN = `/^(${ROLES_WITH_NATIVE_ELEMENT.join('|')})$/`;
const NATIVE_ROLE_SELECTOR = `JSXAttribute[name.name='role'][value.value=${NATIVE_ROLE_PATTERN}]`;
const UNPAIRED_STATE_SETTER_SELECTOR =
  'VariableDeclarator[init.callee.name="useState"] > ArrayPattern > Identifier:nth-child(2):not([name=/^set[A-Z]/])';
const NATIVE_ROLE_EXPRESSION_SELECTOR = `JSXAttribute[name.name='role'] > JSXExpressionContainer Literal[value=${NATIVE_ROLE_PATTERN}]`;

export default defineConfig([
  globalIgnores(['dist', 'coverage', 'dev-dist', 'build', '**/*.min.js']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite
    ],
    languageOptions: {
      globals: globals.browser
    }
  },
  {
    files: ['scripts/**/*.ts'],
    languageOptions: {
      globals: globals.node
    }
  },
  {
    files: ['src/**/*.{ts,tsx}', 'tests/**/*.{ts,tsx}'],
    plugins: {
      local: localRules,
      sonarjs
    },
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname
      }
    },
    rules: {
      ...sonarjs.configs.recommended.rules,
      '@typescript-eslint/no-misused-promises': [
        'error',
        { checksVoidReturn: { attributes: false } }
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: NATIVE_ROLE_SELECTOR,
          message:
            'Usa el elemento nativo (<fieldset>, <section>, <a>, <h2>…) en lugar del rol ARIA (Sonar S6819).'
        },
        {
          selector: NATIVE_ROLE_EXPRESSION_SELECTOR,
          message:
            'Usa el elemento nativo (<fieldset>, <section>, <a>, <h2>…) en lugar del rol ARIA, también cuando el rol es condicional (Sonar S6819).'
        },
        {
          selector: UNPAIRED_STATE_SETTER_SELECTOR,
          message:
            'El segundo valor de useState se llama set + el nombre del estado (Sonar S6754).'
        }
      ],
      'local/no-comments': 'error',
      'local/no-reexport': 'error',
      'no-unneeded-ternary': ['error', { defaultAssignment: false }],
      '@typescript-eslint/prefer-optional-chain': 'error'
    }
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'local/no-hardcoded-ui-text': 'error',
      'sonarjs/cognitive-complexity': ['error', 15]
    }
  }
]);

import { describe, expect, it } from 'vitest';

import {
  resolveLegalHref,
  type ResolvedHref
} from '../../../src/shared/legal/resolveLegalHref';

describe('resolveLegalHref', () => {
  it.each([
    ['./aviso-legal.md', { kind: 'internal', to: '/legal' }],
    ['aviso-legal.md', { kind: 'internal', to: '/legal' }],
    ['./politica-privacidad.md', { kind: 'internal', to: '/privacidad' }],
    ['./terminos-de-uso.md', { kind: 'internal', to: '/terminos' }],
    ['https://www.aepd.es', { kind: 'external', href: 'https://www.aepd.es/' }],
    [
      'http://example.com/test',
      { kind: 'external', href: 'http://example.com/test' }
    ],
    ['./otro.md', { kind: 'text' }],
    ['../x', { kind: 'text' }],
    ['/ruta', { kind: 'text' }],
    ['#ancla', { kind: 'text' }],
    ['javascript:alert(1)', { kind: 'text' }],
    ['data:text/html,x', { kind: 'text' }],
    [
      'mailto:hola@mibancal.app',
      { kind: 'mailto', href: 'mailto:hola@mibancal.app' }
    ],
    ['mailto:a@b.c', { kind: 'text' }],
    ['mailto:hola@mibancal.app?subject=x', { kind: 'text' }],
    ['mailto:', { kind: 'text' }],
    ['http://', { kind: 'text' }],
    ['', { kind: 'text' }]
  ] as const satisfies readonly (readonly [string, ResolvedHref])[])(
    'resolves %s to %j',
    (input, expected) => {
      const result = resolveLegalHref(input);

      expect(result).toEqual(expected);
    }
  );
});

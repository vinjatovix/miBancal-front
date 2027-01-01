import { describe, expect, it } from 'vitest';

import { settingsMessages } from '../../../src/i18n/messages/settings';
import {
  LEGAL_DOCUMENTS,
  PRIVACY_POLICY_VERSION,
  TERMS_OF_USE_VERSION,
  type LegalDocumentId
} from '../../../src/shared/legal/legalDocuments';
import { LEGAL_OWNER_NAME } from '../../../src/shared/legal/legalIdentity';
import { resolveLegalHref } from '../../../src/shared/legal/resolveLegalHref';
import { parseMarkdownBlocks } from '../../../src/shared/utils/markdown/parseMarkdownBlocks';
import type {
  MarkdownBlock,
  MarkdownInline
} from '../../../src/shared/utils/markdown/markdownTypes';

function collectInlines(block: MarkdownBlock): MarkdownInline[] {
  switch (block.type) {
    case 'heading':
    case 'paragraph':
      return [...block.children];
    case 'list':
      return block.items.flat();
    case 'table':
      return [...block.header.flat(), ...block.rows.flat().flat()];
  }
}

function traverseInlines(
  inlines: readonly MarkdownInline[],
  visitor: (inline: MarkdownInline) => void
): void {
  for (const inline of inlines) {
    visitor(inline);
    if ('children' in inline) {
      traverseInlines(inline.children, visitor);
    }
  }
}

async function loadLegalText(id: LegalDocumentId): Promise<string> {
  const document = LEGAL_DOCUMENTS.find((doc) => doc.id === id);
  if (!document) {
    throw new Error(`Legal document not found: ${id}`);
  }
  const source = await document.loadSource();
  return source.replaceAll(/\s+/g, ' ');
}

function writtenDate(version: string): string {
  return new Intl.DateTimeFormat('es-ES', {
    dateStyle: 'long',
    timeZone: 'UTC'
  }).format(new Date(version));
}

async function loadPolicySection(number: string): Promise<string> {
  const text = await loadLegalText('privacyPolicy');
  const section = text
    .split(/(?= #{2,3} \d)/)
    .find((part) => part.replace(/^ #+ /, '').startsWith(`${number} `));
  if (!section) {
    throw new Error(`Section not found in the privacy policy: ${number}`);
  }
  return section;
}

describe('actual legal documents content validation', () => {
  it.each(LEGAL_DOCUMENTS.map((doc) => [doc.id, doc]))(
    '%s has exactly one level 1 heading',
    async (_id, document) => {
      const source = await document.loadSource();
      const blocks = parseMarkdownBlocks(source);
      const level1Headings = blocks.filter(
        (b) => b.type === 'heading' && b.level === 1
      );

      expect(level1Headings).toHaveLength(1);
    }
  );

  it.each(LEGAL_DOCUMENTS.map((doc) => [doc.id, doc]))(
    '%s has clean text nodes without leftover markup and valid paragraph starts',
    async (_id, document) => {
      const source = await document.loadSource();
      const blocks = parseMarkdownBlocks(source);

      const paragraphsStartingWithPipesOrHashes = blocks.filter(
        (b) =>
          b.type === 'paragraph' &&
          b.children.length > 0 &&
          b.children[0].type === 'text' &&
          (b.children[0].value.startsWith('|') ||
            b.children[0].value.startsWith('#'))
      );
      expect(paragraphsStartingWithPipesOrHashes).toHaveLength(0);

      const allInlines = blocks.flatMap(collectInlines);
      const textNodes: string[] = [];
      traverseInlines(allInlines, (node) => {
        if (node.type === 'text') {
          textNodes.push(node.value);
        }
      });

      for (const text of textNodes) {
        expect(text).not.toContain('**');
        expect(text).not.toContain('](');
      }
    }
  );

  it.each(LEGAL_DOCUMENTS.map((doc) => [doc.id, doc]))(
    '%s resolves all links as internal or external',
    async (_id, document) => {
      const source = await document.loadSource();
      const blocks = parseMarkdownBlocks(source);
      const allInlines = blocks.flatMap(collectInlines);

      const links: string[] = [];
      traverseInlines(allInlines, (node) => {
        if (node.type === 'link') {
          links.push(node.href);
        }
      });

      for (const href of links) {
        const resolved = resolveLegalHref(href);
        expect(resolved.kind).not.toBe('text');
      }
    }
  );

  it('verifies privacy policy has at least two tables', async () => {
    const privacyDoc = LEGAL_DOCUMENTS.find(
      (doc) => doc.id === 'privacyPolicy'
    );
    if (!privacyDoc) {
      throw new Error('Privacy policy document not found');
    }

    const source = await privacyDoc.loadSource();
    const blocks = parseMarkdownBlocks(source);
    const tables = blocks.filter((b) => b.type === 'table');

    expect(tables.length).toBeGreaterThanOrEqual(2);
  });

  it('renders owner name from legal identity as literal text in legal notice', async () => {
    const legalNotice = LEGAL_DOCUMENTS.find((doc) => doc.id === 'legalNotice');
    if (!legalNotice) {
      throw new Error('Legal notice document not found');
    }

    const source = await legalNotice.loadSource();
    const blocks = parseMarkdownBlocks(source);
    const allInlines = blocks.flatMap(collectInlines);

    const textNodes: string[] = [];
    traverseInlines(allInlines, (node) => {
      if (node.type === 'text') {
        textNodes.push(node.value);
      }
    });

    const hasOwnerName = textNodes.some((text) =>
      text.includes(LEGAL_OWNER_NAME)
    );
    expect(hasOwnerName).toBe(true);
  });

  it('applies the terms from the date of their version and leaves no pending mark', async () => {
    const texts = await Promise.all(
      LEGAL_DOCUMENTS.map(({ id }) => loadLegalText(id))
    );

    expect(await loadLegalText('termsOfUse')).toContain(
      `Vigentes desde el ${writtenDate(TERMS_OF_USE_VERSION)}.`
    );
    expect(texts.join(' ')).not.toContain('[PENDIENTE');
  });

  describe.each(['privacyPolicy', 'termsOfUse'] as const)('%s', (id) => {
    it.each(['cuando esté disponible', 'el tiempo necesario'])(
      'does not say "%s"',
      async (outdatedPhrase) => {
        expect(await loadLegalText(id)).not.toContain(outdatedPhrase);
      }
    );

    it.each([
      settingsMessages.settings.delete_account.action,
      settingsMessages.settings.data_export.action
    ])('names the settings button "%s"', async (action) => {
      expect(await loadLegalText(id)).toContain(`«${action}»`);
    });
  });

  it.each([
    'Después de borrar tu cuenta, tus datos pueden permanecer en nuestras copias de seguridad cifradas durante unos 30 días como máximo. Solo las usamos para recuperar el servicio tras un fallo grave y después se borran automáticamente.',
    'Si has editado fichas del catálogo, tu nombre de usuario sigue en ellas como autor'
  ])('privacyPolicy says what stays after erasure: %s', async (statement) => {
    expect(await loadLegalText('privacyPolicy')).toContain(statement);
  });

  it('dates the privacy policy on the day of its version', async () => {
    expect(await loadLegalText('privacyPolicy')).toContain(
      `**Última actualización:** ${writtenDate(PRIVACY_POLICY_VERSION)} `
    );
  });

  it('does not deny that editors see the log and the reminders', async () => {
    expect(await loadLegalText('privacyPolicy')).not.toContain(
      'No ven tu cuaderno de cultivo ni tus recordatorios'
    );
  });

  it.each([
    ['2.', 'the nursery among the details', 'el vivero de un plantón'],
    [
      '2.2',
      'that editors see the log and the reminders',
      'El cuaderno de cultivo y los recordatorios de esa ubicación.'
    ],
    [
      '2.2',
      'that editors see the nursery',
      'Sus bancales, invernaderos y cultivos, con el vivero de cada plantón si está escrito.'
    ],
    [
      '2.2',
      'that the copy of an editor can keep the nursery without access',
      'Esa copia lleva el vivero de las plantaciones del cuaderno anotadas a su nombre, aunque lo escribieras tú y aunque ya no puedan abrir la ubicación.'
    ],
    [
      '7.',
      'that the copy has every nursery of the own gardens',
      'En tus huertos: el de los cultivos y el de las plantaciones del cuaderno, lo escribiera quien lo escribiera.'
    ],
    [
      '7.',
      'that the copy has nurseries of the gardens of others',
      'En huertos de otras personas: el de las plantaciones del cuaderno anotadas a tu nombre. Puede haberlo escrito otra persona, y la plantación puede ser de una ubicación que ya no puedes abrir.'
    ],
    [
      '2.2',
      'who sees the work done in the gardens of others',
      'Esa persona los ve con tu nombre de usuario y puede borrarlos. También los ven las demás personas que la editan.'
    ],
    [
      '6.1',
      'that the work stays without the name after erasure',
      'Si borras tu cuenta, lo que quede se conserva sin tu nombre.'
    ],
    [
      '7.',
      'that the copy has the work done in the gardens of others',
      'las labores que anotaste y los recordatorios que creaste en huertos de otras personas, aunque ya no puedas abrirlos.'
    ]
  ])(
    'section %s of the privacy policy says %s',
    async (number, _, statement) => {
      expect(await loadPolicySection(number)).toContain(statement);
    }
  );
});

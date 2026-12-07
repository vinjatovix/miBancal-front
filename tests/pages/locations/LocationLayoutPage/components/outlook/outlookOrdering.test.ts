import { describe, expect, it } from 'vitest';

import {
  groupByAttention,
  type OutlookOrderable
} from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/outlookOrdering';
import type { AttentionView } from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/outlookValueViews';

function item(
  slug: string,
  name: string,
  attention: AttentionView
): OutlookOrderable {
  return { slug, name, attention };
}

function slugs(items: readonly OutlookOrderable[]): string[] {
  return items.map((entry) => entry.slug);
}

describe('groupByAttention', () => {
  it('ranks now, soon and watch as prominent in that order', () => {
    const groups = groupByAttention([
      item('vigilar', 'Vigilar', 'watch'),
      item('ahora', 'Ahora', 'now'),
      item('pronto', 'Pronto', 'soon')
    ]);

    expect(slugs(groups.prominent)).toEqual(['ahora', 'pronto', 'vigilar']);
  });

  it('separates the quiet entries and the entries without a known attention', () => {
    const groups = groupByAttention([
      item('desconocida', 'Desconocida', 'unknown'),
      item('tranquila', 'Tranquila', 'none'),
      item('ahora', 'Ahora', 'now')
    ]);

    expect(slugs(groups.prominent)).toEqual(['ahora']);
    expect(slugs(groups.quiet)).toEqual(['tranquila']);
    expect(slugs(groups.unrated)).toEqual(['desconocida']);
  });

  it('orders by name ignoring case and accents when the attention is the same', () => {
    const groups = groupByAttention([
      item('botrytis', 'Botrytis', 'watch'),
      item('alternaria', 'Alternaria', 'watch'),
      item('acaro', 'ácaro', 'watch')
    ]);

    expect(slugs(groups.prominent)).toEqual([
      'acaro',
      'alternaria',
      'botrytis'
    ]);
  });

  it('orders by slug when the attention and the name are the same', () => {
    const groups = groupByAttention([
      item('oidio-b', 'Oídio', 'none'),
      item('oidio-a', 'Oidio', 'none')
    ]);

    expect(slugs(groups.quiet)).toEqual(['oidio-a', 'oidio-b']);
  });

  it('keeps every entry when two entries are identical', () => {
    const groups = groupByAttention([
      item('oidio', 'Oídio', 'watch'),
      item('oidio', 'Oídio', 'watch'),
      item('acaro', 'Ácaro', 'watch')
    ]);

    expect(slugs(groups.prominent)).toEqual(['acaro', 'oidio', 'oidio']);
  });

  it('does not change the list it receives', () => {
    const items = [
      item('vigilar', 'Vigilar', 'watch'),
      item('ahora', 'Ahora', 'now')
    ];

    groupByAttention(items);

    expect(slugs(items)).toEqual(['vigilar', 'ahora']);
  });
});

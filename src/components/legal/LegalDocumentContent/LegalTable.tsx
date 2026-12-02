import type { ReactNode } from 'react';

import { t } from '../../../i18n/core/t';
import { keyedByContent } from '../../../shared/utils/keyedByContent';
import type { MarkdownInline } from '../../../shared/utils/markdown/markdownTypes';
import { LegalInlineContent } from './LegalInlineContent';

interface LegalTableProps {
  readonly header: readonly (readonly MarkdownInline[])[];
  readonly rows: readonly (readonly (readonly MarkdownInline[])[])[];
  readonly labelledBy?: string;
}

export function LegalTable({
  header,
  rows,
  labelledBy
}: LegalTableProps): ReactNode {
  return (
    <section
      className="legal-document__table-scroll"
      tabIndex={0}
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : t('legal.table_region')}
    >
      <table>
        <thead>
          <tr>
            {keyedByContent(header).map(({ key, item: col }) => (
              <th key={key} scope="col">
                <LegalInlineContent inlines={col} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {keyedByContent(rows).map(({ key: rowKey, item: row }) => (
            <tr key={rowKey}>
              {keyedByContent(row).map(({ key: cellKey, item: cell }) => (
                <td key={cellKey}>
                  <LegalInlineContent inlines={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

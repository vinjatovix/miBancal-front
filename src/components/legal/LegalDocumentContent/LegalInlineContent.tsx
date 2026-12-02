import { Fragment, type ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { t } from '../../../i18n/core/t';
import { resolveLegalHref } from '../../../shared/legal/resolveLegalHref';
import { keyedByContent } from '../../../shared/utils/keyedByContent';
import type { MarkdownInline } from '../../../shared/utils/markdown/markdownTypes';

interface LegalInlineContentProps {
  readonly inlines: readonly MarkdownInline[];
}

export function LegalInlineContent({
  inlines
}: LegalInlineContentProps): ReactNode {
  return (
    <>
      {keyedByContent(inlines).map(({ key, item: inline }) => {
        switch (inline.type) {
          case 'text':
            return <Fragment key={key}>{inline.value}</Fragment>;
          case 'strong':
            return (
              <strong key={key}>
                <LegalInlineContent inlines={inline.children} />
              </strong>
            );
          case 'emphasis':
            return (
              <em key={key}>
                <LegalInlineContent inlines={inline.children} />
              </em>
            );
          case 'link': {
            const resolved = resolveLegalHref(inline.href);
            if (resolved.kind === 'internal') {
              return (
                <Link key={key} to={resolved.to}>
                  <LegalInlineContent inlines={inline.children} />
                </Link>
              );
            }
            if (resolved.kind === 'mailto') {
              return (
                <a key={key} href={resolved.href}>
                  <LegalInlineContent inlines={inline.children} />
                </a>
              );
            }
            if (resolved.kind === 'external') {
              return (
                <a
                  key={key}
                  href={resolved.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <LegalInlineContent inlines={inline.children} />{' '}
                  <span className="sr-only">{t('legal.new_tab')}</span>
                </a>
              );
            }
            return (
              <Fragment key={key}>
                <LegalInlineContent inlines={inline.children} />
              </Fragment>
            );
          }
        }
      })}
    </>
  );
}

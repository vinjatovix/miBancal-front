import {
  findLegalDocumentBySourceFile,
  type LegalDocument
} from './legalDocuments';

export type ResolvedHref =
  | { readonly kind: 'internal'; readonly to: LegalDocument['path'] }
  | { readonly kind: 'external'; readonly href: string }
  | { readonly kind: 'mailto'; readonly href: string }
  | { readonly kind: 'text' };

const EMAIL_ADDRESS_PATTERN = /^[^\s@?#&]+@[^\s@?#&]+\.[a-z]{2,}$/i;

function resolveMailtoHref(href: string): ResolvedHref | null {
  if (!href.startsWith('mailto:')) {
    return null;
  }

  const address = href.slice('mailto:'.length);
  return EMAIL_ADDRESS_PATTERN.test(address)
    ? { kind: 'mailto', href: `mailto:${address}` }
    : { kind: 'text' };
}

export function resolveLegalHref(href: string): ResolvedHref {
  if (!href) {
    return { kind: 'text' };
  }

  const normalizedFile = href.startsWith('./') ? href.slice(2) : href;
  const internalDoc = findLegalDocumentBySourceFile(normalizedFile);
  if (internalDoc) {
    return { kind: 'internal', to: internalDoc.path };
  }

  const mailto = resolveMailtoHref(href);
  if (mailto) {
    return mailto;
  }

  try {
    const parsedUrl = new URL(href);
    if (parsedUrl.protocol === 'http:' || parsedUrl.protocol === 'https:') {
      return { kind: 'external', href: parsedUrl.href };
    }
  } catch {
    return { kind: 'text' };
  }

  return { kind: 'text' };
}

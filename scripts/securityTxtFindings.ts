import type { Finding } from './findings.ts';

const EXPECTED_CONTACTS = [
  'mailto:security@mibancal.app',
  'mailto:hola@mibancal.app'
];
const EXPECTED_CANONICALS = [
  'https://www.mibancal.app/.well-known/security.txt',
  'https://dev.mibancal.app/.well-known/security.txt'
];
const EXPECTED_LANGUAGES = 'es, en';
const ISO_DATE_WITH_ZONE =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;
const MINIMUM_VALIDITY_MS = 30 * 24 * 60 * 60 * 1000;
const RENEWAL_HINT =
  'set Expires in public/.well-known/security.txt to a date within one year';

function fieldValues(content: string, field: string): string[] {
  const prefix = `${field}:`;
  return content
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith(prefix))
    .map((line) => line.slice(prefix.length).trim());
}

function contactFindings(content: string): Finding[] {
  const contacts = fieldValues(content, 'Contact');
  const isExpected =
    contacts.length === EXPECTED_CONTACTS.length &&
    contacts.every((contact, index) => contact === EXPECTED_CONTACTS[index]);
  return isExpected
    ? []
    : [
        {
          message: `Contact must be, in this order: ${EXPECTED_CONTACTS.join(', ')}`
        }
      ];
}

function oneYearAfter(now: Date): Date {
  const limit = new Date(now);
  limit.setUTCFullYear(limit.getUTCFullYear() + 1);
  return limit;
}

function expiryFindings(content: string, now: Date): Finding[] {
  const [expires] = fieldValues(content, 'Expires');
  if (expires === undefined) {
    return [{ message: 'Missing Expires field' }];
  }
  const expiry = new Date(expires);
  if (!ISO_DATE_WITH_ZONE.test(expires) || Number.isNaN(expiry.getTime())) {
    return [
      { message: `Expires "${expires}" is not ISO 8601 with a time zone` }
    ];
  }
  if (expiry.getTime() - now.getTime() <= MINIMUM_VALIDITY_MS) {
    return [
      {
        message: `Expires ${expires} has passed or expires in less than 30 days: ${RENEWAL_HINT}`
      }
    ];
  }
  if (expiry > oneYearAfter(now)) {
    return [
      {
        message: `Expires ${expires} is more than one year away: ${RENEWAL_HINT}`
      }
    ];
  }
  return [];
}

function languageFindings(content: string): Finding[] {
  const [languages] = fieldValues(content, 'Preferred-Languages');
  return languages === EXPECTED_LANGUAGES
    ? []
    : [{ message: `Preferred-Languages must be "${EXPECTED_LANGUAGES}"` }];
}

function canonicalFindings(content: string): Finding[] {
  const canonicals = fieldValues(content, 'Canonical');
  return EXPECTED_CANONICALS.filter((url) => !canonicals.includes(url)).map(
    (url) => ({ message: `Missing Canonical: ${url}` })
  );
}

export function findSecurityTxtFindings(content: string, now: Date): Finding[] {
  return [
    ...contactFindings(content),
    ...expiryFindings(content, now),
    ...languageFindings(content),
    ...canonicalFindings(content)
  ];
}

import { describe, expect, it } from 'vitest';

import {
  readJournalSearch,
  writeJournalSearch
} from '../../../../src/pages/journal/utils/journalSearch';

describe('journalSearch (permission filter)', () => {
  it('reads valid permission values owner and editor as clean', () => {
    const ownerParams = new URLSearchParams('permission=owner');
    const { search: ownerSearch, isClean: ownerClean } =
      readJournalSearch(ownerParams);
    expect(ownerSearch.permission).toBe('owner');
    expect(ownerClean).toBe(true);

    const editorParams = new URLSearchParams('permission=editor');
    const { search: editorSearch, isClean: editorClean } =
      readJournalSearch(editorParams);
    expect(editorSearch.permission).toBe('editor');
    expect(editorClean).toBe(true);
  });

  it('drops invalid permission values and marks search as unclean', () => {
    const invalidParams = new URLSearchParams('permission=admin');
    const { search, isClean } = readJournalSearch(invalidParams);

    expect(search.permission).toBeUndefined();
    expect(isClean).toBe(false);
  });

  it('reads search as clean when permission is absent', () => {
    const params = new URLSearchParams('');
    const { search, isClean } = readJournalSearch(params);

    expect(search.permission).toBeUndefined();
    expect(isClean).toBe(true);
  });

  it('writes permission to search params when present and omits when absent', () => {
    const paramsWithOwner = writeJournalSearch({
      permission: 'owner',
      log: {},
      agenda: { status: 'pending' }
    });
    expect(paramsWithOwner.get('permission')).toBe('owner');

    const paramsWithout = writeJournalSearch({
      log: {},
      agenda: { status: 'pending' }
    });
    expect(paramsWithout.has('permission')).toBe(false);
  });
});

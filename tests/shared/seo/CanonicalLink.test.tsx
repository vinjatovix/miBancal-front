import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { CanonicalLink } from '../../../src/shared/seo/CanonicalLink';
import { canonicalUrls } from '../../test-utils/canonicalUrls';

describe('CanonicalLink', () => {
  it('declares one absolute URL in the head while it is mounted', () => {
    const { unmount } = render(
      <CanonicalLink path="/families/Lili%C3%A1ceas" />
    );

    expect(canonicalUrls()).toEqual([
      'https://www.mibancal.app/families/Lili%C3%A1ceas'
    ]);

    unmount();

    expect(canonicalUrls()).toEqual([]);
  });
});

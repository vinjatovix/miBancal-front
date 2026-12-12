import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { useDocumentTitle } from '../../../src/shared/hooks/useDocumentTitle';

describe('useDocumentTitle', () => {
  beforeEach(() => {
    document.title = 'Título Original';
  });

  it('sets document.title to provided title on mount', () => {
    renderHook(() => useDocumentTitle('Nuevo Título'));

    expect(document.title).toBe('Nuevo Título');
  });

  it('updates document.title when title argument changes', () => {
    const { rerender } = renderHook(({ title }) => useDocumentTitle(title), {
      initialProps: { title: 'Título 1' }
    });

    rerender({ title: 'Título 2' });

    expect(document.title).toBe('Título 2');
  });

  it('restores previous document.title upon unmounting', () => {
    const { unmount } = renderHook(() => useDocumentTitle('Título Temporal'));

    unmount();

    expect(document.title).toBe('Título Original');
  });

  it('keeps a title set by someone else after mounting', () => {
    const { unmount } = renderHook(() => useDocumentTitle('Título Temporal'));
    document.title = 'Título de la siguiente página';

    unmount();

    expect(document.title).toBe('Título de la siguiente página');
  });
});

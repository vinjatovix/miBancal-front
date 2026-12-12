import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useTermsAcceptance } from '../../../../src/pages/auth/hooks/useTermsAcceptance';

describe('useTermsAcceptance', () => {
  it('initializes with unaccepted and untouched state', () => {
    const { result } = renderHook(() => useTermsAcceptance());

    expect(result.current.accepted).toBe(false);
    expect(result.current.touched).toBe(false);
    expect(result.current.showError).toBe(false);
  });

  it('marks field as touched and shows error on markTouched when not accepted', () => {
    const { result } = renderHook(() => useTermsAcceptance());

    act(() => {
      result.current.markTouched();
    });

    expect(result.current.touched).toBe(true);
    expect(result.current.showError).toBe(true);
    expect(result.current.accepted).toBe(false);
  });

  it('marks field as accepted and touched with no error when setAccepted(true) is called', () => {
    const { result } = renderHook(() => useTermsAcceptance());

    act(() => {
      result.current.setAccepted(true);
    });

    expect(result.current.accepted).toBe(true);
    expect(result.current.touched).toBe(true);
    expect(result.current.showError).toBe(false);
  });

  it('shows error when setAccepted(false) is called after being accepted', () => {
    const { result } = renderHook(() => useTermsAcceptance());

    act(() => {
      result.current.setAccepted(true);
    });
    act(() => {
      result.current.setAccepted(false);
    });

    expect(result.current.accepted).toBe(false);
    expect(result.current.touched).toBe(true);
    expect(result.current.showError).toBe(true);
  });

  it('returns to initial state on a clean new mount', () => {
    const firstHook = renderHook(() => useTermsAcceptance());
    act(() => {
      firstHook.result.current.setAccepted(true);
    });
    firstHook.unmount();

    const secondHook = renderHook(() => useTermsAcceptance());

    expect(secondHook.result.current.accepted).toBe(false);
    expect(secondHook.result.current.touched).toBe(false);
    expect(secondHook.result.current.showError).toBe(false);
  });

  it('does not write to any storage during interactions', () => {
    const storageSpy = vi.spyOn(Storage.prototype, 'setItem');
    const { result } = renderHook(() => useTermsAcceptance());

    act(() => {
      result.current.setAccepted(true);
      result.current.markTouched();
      result.current.setAccepted(false);
    });

    expect(storageSpy).not.toHaveBeenCalled();

    storageSpy.mockRestore();
  });
});

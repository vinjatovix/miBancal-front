import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useReminderAnomalies } from '../../../../src/pages/reminders/hooks/useReminderAnomalies';
import { toReminderView } from '../../../../src/pages/reminders/utils/reminderView';
import { getAnomalySummariesBySlugs } from '../../../../src/services/anomalies.service';
import { AuthProvider } from '../../../../src/shared/auth/AuthContext';
import { setStoredToken } from '../../../../src/shared/auth/session';
import { createTestJwt } from '../../../fixtures/auth/authFixtures';
import { buildAnomalySummary } from '../../../fixtures/anomalies/buildAnomalySummary';
import { buildReminder } from '../../../fixtures/reminders/buildReminder';
import { buildSystemReminder } from '../../../fixtures/reminders/buildSystemReminder';

vi.mock('../../../../src/services/anomalies.service', () => ({
  getAnomalySummariesBySlugs: vi.fn()
}));

const mockedGetAnomalies = vi.mocked(getAnomalySummariesBySlugs);

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } }
  });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>{children}</AuthProvider>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  setStoredToken(createTestJwt());
});

describe('useReminderAnomalies', () => {
  it('returns empty map when views have no anomaly slugs', () => {
    const views = [toReminderView(buildReminder())];
    const wrapper = createWrapper();

    const { result } = renderHook(() => useReminderAnomalies(views), {
      wrapper
    });

    expect(result.current.size).toBe(0);
    expect(mockedGetAnomalies).not.toHaveBeenCalled();
  });

  it('fetches deduplicated sorted slugs and maps summaries by slug', async () => {
    const summaryMildiu = buildAnomalySummary({
      slug: 'mildiu',
      name: 'Mildiu'
    });
    const summaryOruga = buildAnomalySummary({
      slug: 'oruga-del-tomate',
      name: 'Oruga del tomate'
    });
    mockedGetAnomalies.mockResolvedValue([summaryMildiu, summaryOruga]);

    const views = [
      toReminderView(
        buildSystemReminder('weatherRisk', {
          overrides: { anomalySlug: 'oruga-del-tomate' }
        })
      ),
      toReminderView(
        buildSystemReminder('weatherRisk', {
          overrides: { anomalySlug: 'mildiu' }
        })
      ),
      toReminderView(
        buildSystemReminder('weatherRisk', {
          overrides: { anomalySlug: 'mildiu' }
        })
      )
    ];
    const wrapper = createWrapper();

    const { result } = renderHook(() => useReminderAnomalies(views), {
      wrapper
    });

    await waitFor(() => {
      expect(result.current.size).toBe(2);
    });

    expect(mockedGetAnomalies).toHaveBeenCalledWith([
      'mildiu',
      'oruga-del-tomate'
    ]);
    expect(result.current.get('mildiu')).toEqual(summaryMildiu);
    expect(result.current.get('oruga-del-tomate')).toEqual(summaryOruga);
    expect(result.current.get('absent-slug')).toBeUndefined();
  });

  it('returns empty map without throwing when anomaly service fails', async () => {
    mockedGetAnomalies.mockRejectedValue(new Error('Network error'));
    const views = [
      toReminderView(
        buildSystemReminder('weatherRisk', {
          overrides: { anomalySlug: 'mildiu' }
        })
      )
    ];
    const wrapper = createWrapper();

    const { result } = renderHook(() => useReminderAnomalies(views), {
      wrapper
    });

    await waitFor(() => {
      expect(mockedGetAnomalies).toHaveBeenCalled();
    });

    expect(result.current.size).toBe(0);
  });
});

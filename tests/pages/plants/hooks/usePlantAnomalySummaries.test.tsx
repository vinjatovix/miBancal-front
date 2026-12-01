import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';

import { usePlantAnomalySummaries } from '../../../../src/pages/plants/hooks/usePlantAnomalySummaries';
import { getAnomalySummariesBySlugs } from '../../../../src/services/anomalies.service';
import { AuthProvider } from '../../../../src/shared/auth/AuthContext';
import {
  clearStoredToken,
  setStoredToken
} from '../../../../src/shared/auth/session';
import { anomalyKeys } from '../../../../src/shared/reactQuery/anomalyKeys';
import { COLLABORATOR_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import { buildAnomalySummary } from '../../../fixtures/anomalies/buildAnomalySummary';
import { createTestQueryClient } from '../../../test-utils/createTestQueryClient';

vi.mock('../../../../src/services/anomalies.service', () => ({
  getAnomalySummariesBySlugs: vi.fn()
}));

const mockedGetSummaries = vi.mocked(getAnomalySummariesBySlugs);

function renderUseSummaries(slugs: readonly string[] | undefined) {
  const queryClient = createTestQueryClient();
  const rendered = renderHook(() => usePlantAnomalySummaries(slugs), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>
        <AuthProvider>{children}</AuthProvider>
      </QueryClientProvider>
    )
  });
  return { queryClient, ...rendered };
}

beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
  clearStoredToken();
});

describe('usePlantAnomalySummaries', () => {
  it.each([[undefined], [[]]])(
    'stays idle without calling the service for %j',
    (slugs) => {
      const { result } = renderUseSummaries(slugs);

      expect(mockedGetSummaries).not.toHaveBeenCalled();
      expect(result.current.fetchStatus).toBe('idle');
    }
  );

  it('calls the service once and keys the cache by sorted unique slugs', async () => {
    const summaries = [buildAnomalySummary()];
    mockedGetSummaries.mockResolvedValue(summaries);

    const { result, queryClient } = renderUseSummaries([
      'pulgon-verde',
      'mildiu',
      'pulgon-verde'
    ]);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mockedGetSummaries).toHaveBeenCalledTimes(1);
    expect(
      queryClient.getQueryData(
        anomalyKeys.bySlugs(['mildiu', 'pulgon-verde'], 'public')
      )
    ).toEqual(summaries);
  });

  it('uses the editorial scope for editors', async () => {
    setStoredToken(COLLABORATOR_TEST_TOKEN);
    const summaries = [buildAnomalySummary()];
    mockedGetSummaries.mockResolvedValue(summaries);

    const { result, queryClient } = renderUseSummaries(['mildiu']);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(
      queryClient.getQueryData(anomalyKeys.bySlugs(['mildiu'], 'editorial'))
    ).toEqual(summaries);
  });

  it('exposes the service data without reordering it', async () => {
    const summaries = [
      buildAnomalySummary({ slug: 'pulgon-verde', category: 'pest' }),
      buildAnomalySummary()
    ];
    mockedGetSummaries.mockResolvedValue(summaries);

    const { result } = renderUseSummaries(['mildiu', 'pulgon-verde']);

    await waitFor(() => expect(result.current.data).toBe(summaries));
  });
});

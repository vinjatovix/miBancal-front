import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';

import { usePlantFormValidationContext } from '../../../../../../src/pages/plants/components/PlantForm/hooks/usePlantFormValidationContext';
import { getAnomalySummariesBySlugs } from '../../../../../../src/services/anomalies.service';
import { AuthProvider } from '../../../../../../src/shared/auth/AuthContext';
import {
  buildAnomalySummary,
  buildRetiredAnomalySummary
} from '../../../../../fixtures/anomalies/buildAnomalySummary';
import { createTestQueryClient } from '../../../../../test-utils/createTestQueryClient';

vi.mock('../../../../../../src/services/anomalies.service', () => ({
  getAnomalySummariesBySlugs: vi.fn()
}));

const mockedGetSummaries = vi.mocked(getAnomalySummariesBySlugs);

function renderContext(initialSlugs: readonly string[]) {
  const queryClient = createTestQueryClient();
  return renderHook(
    ({ slugs }: { slugs: readonly string[] }) =>
      usePlantFormValidationContext(slugs),
    {
      initialProps: { slugs: initialSlugs },
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={queryClient}>
          <AuthProvider>{children}</AuthProvider>
        </QueryClientProvider>
      )
    }
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('usePlantFormValidationContext', () => {
  it('has no retired slugs while the summaries load', () => {
    mockedGetSummaries.mockImplementation(() => new Promise(() => {}));
    const slugs = ['mildiu'];

    const { result } = renderContext(slugs);

    expect(result.current.originalAnomalies).toBe(slugs);
    expect(result.current.retiredSlugs.size).toBe(0);
  });

  it('flags retired and missing slugs once resolved', async () => {
    mockedGetSummaries.mockResolvedValue([
      buildAnomalySummary(),
      buildRetiredAnomalySummary({ slug: 'oidio' })
    ]);

    const { result } = renderContext(['mildiu', 'oidio', 'desconocida']);

    await waitFor(() =>
      expect([...result.current.retiredSlugs]).toEqual(['oidio', 'desconocida'])
    );
  });

  it('keeps the same context once resolved while inputs do not change', async () => {
    mockedGetSummaries.mockResolvedValue([buildRetiredAnomalySummary()]);
    const slugs = ['mildiu'];

    const { result, rerender } = renderContext(slugs);
    await waitFor(() =>
      expect([...result.current.retiredSlugs]).toEqual(['mildiu'])
    );
    const first = result.current;

    rerender({ slugs });

    expect(result.current).toBe(first);
  });
});

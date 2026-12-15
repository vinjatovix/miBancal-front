import { useCallback } from 'react';

import type { RemedyPurpose } from '../../../../../types/Anomaly/Anomaly';
import type {
  AnomalyFormState,
  AnomalyRemedyFormItem,
  SupportResourceFormItem
} from '../types';

export function useAnomalyRemediesHandlers(
  remedies: readonly AnomalyRemedyFormItem[],
  setField: <K extends keyof AnomalyFormState>(
    field: K,
    value: AnomalyFormState[K]
  ) => void
) {
  const onAddRemedy = useCallback(
    (slug: string) => {
      setField('remedies', [
        ...remedies,
        {
          id: crypto.randomUUID(),
          input: slug,
          purposes: [],
          resources: []
        }
      ]);
    },
    [remedies, setField]
  );

  const onRemoveRemedy = useCallback(
    (id: string) => {
      setField(
        'remedies',
        remedies.filter((r) => r.id !== id)
      );
    },
    [remedies, setField]
  );

  const onReorderRemedies = useCallback(
    (sourceIndex: number, destinationIndex: number) => {
      if (
        destinationIndex < 0 ||
        destinationIndex >= remedies.length ||
        sourceIndex === destinationIndex
      ) {
        return;
      }
      const next = [...remedies];
      const [moved] = next.splice(sourceIndex, 1);
      next.splice(destinationIndex, 0, moved);
      setField('remedies', next);
    },
    [remedies, setField]
  );

  const onTogglePurpose = useCallback(
    (remedyId: string, purpose: RemedyPurpose) => {
      setField(
        'remedies',
        remedies.map((r) => {
          if (r.id !== remedyId) return r;
          const exists = r.purposes.includes(purpose);
          const nextPurposes = exists
            ? r.purposes.filter((p) => p !== purpose)
            : [...r.purposes, purpose];
          return { ...r, purposes: nextPurposes };
        })
      );
    },
    [remedies, setField]
  );

  const onAddResource = useCallback(
    (remedyId: string) => {
      setField(
        'remedies',
        remedies.map((r) =>
          r.id === remedyId
            ? {
                ...r,
                resources: [
                  ...r.resources,
                  {
                    id: crypto.randomUUID(),
                    url: '',
                    type: 'article' as const,
                    title: '',
                    source: ''
                  }
                ]
              }
            : r
        )
      );
    },
    [remedies, setField]
  );

  const onUpdateResource = useCallback(
    (
      remedyId: string,
      resourceId: string,
      patch: Partial<Omit<SupportResourceFormItem, 'id'>>
    ) => {
      setField(
        'remedies',
        remedies.map((r) =>
          r.id === remedyId
            ? {
                ...r,
                resources: r.resources.map((res) =>
                  res.id === resourceId ? { ...res, ...patch } : res
                )
              }
            : r
        )
      );
    },
    [remedies, setField]
  );

  const onRemoveResource = useCallback(
    (remedyId: string, resourceId: string) => {
      setField(
        'remedies',
        remedies.map((r) =>
          r.id === remedyId
            ? {
                ...r,
                resources: r.resources.filter((res) => res.id !== resourceId)
              }
            : r
        )
      );
    },
    [remedies, setField]
  );

  return {
    onAddRemedy,
    onRemoveRemedy,
    onReorderRemedies,
    onTogglePurpose,
    onAddResource,
    onUpdateResource,
    onRemoveResource
  };
}

import { useMutationState } from '@tanstack/react-query';
import { useMemo } from 'react';

import { reminderMutationKeys } from '../../../shared/reactQuery/reminderKeys';

interface IdentifiableVariables {
  readonly id?: unknown;
}

function extractReminderId(variables: unknown): string | undefined {
  if (typeof variables !== 'object' || variables === null) return undefined;
  const { id } = variables as IdentifiableVariables;
  return typeof id === 'string' && id ? id : undefined;
}

export function useBusyReminderIds(): ReadonlySet<string> {
  const pendingIds = useMutationState({
    filters: {
      mutationKey: reminderMutationKeys.all,
      status: 'pending'
    },
    select: (mutation) => extractReminderId(mutation.state.variables)
  });

  return useMemo(() => {
    const valid = pendingIds.filter(
      (id): id is string => typeof id === 'string'
    );
    return new Set(valid);
  }, [pendingIds]);
}

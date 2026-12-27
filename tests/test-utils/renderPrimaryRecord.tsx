import type { InitialEntry } from 'react-router-dom';

import { createTestQueryClient } from './createTestQueryClient';
import { PrimaryRecordPage } from './PrimaryRecordPage';
import { renderWithProviders } from './renderWithProviders';

export function renderRecord(
  route: InitialEntry,
  queryClient = createTestQueryClient(),
  startsEditing = false
) {
  const { router } = renderWithProviders(
    <PrimaryRecordPage startsEditing={startsEditing} />,
    {
      route,
      path: '/records/:key',
      queryClient,
      exits: [{ path: '/other', element: <p>Otra página</p> }]
    }
  );
  if (!router) throw new Error('The test needs a data router');
  return { router, queryClient };
}

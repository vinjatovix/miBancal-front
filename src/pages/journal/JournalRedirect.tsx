import { Navigate, useLocation } from 'react-router-dom';

import {
  legacyJournalSearch,
  type LegacyJournalPage
} from './utils/legacyJournalSearch';

export interface JournalRedirectProps {
  readonly from: LegacyJournalPage;
}

export default function JournalRedirect({ from }: JournalRedirectProps) {
  const { search } = useLocation();
  const journalSearch = legacyJournalSearch(
    from,
    new URLSearchParams(search)
  ).toString();
  return (
    <Navigate
      replace
      to={{
        pathname: '/journal',
        search: journalSearch ? `?${journalSearch}` : ''
      }}
    />
  );
}

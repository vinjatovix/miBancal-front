import { lazy, Suspense, type ComponentType, type ReactNode } from 'react';

import { LEGAL_NOTICE_UNTIL } from '../../../config/env';
import { useAuth } from '../../../shared/auth/useAuth';
import { reportRejection } from '../../../shared/observability/reportRejection';
import { todayCalendarDate } from '../../../shared/utils/todayCalendarDate';

interface LegalChangeNoticeModule {
  readonly default: ComponentType<{ readonly accountId: string }>;
}

const LegalChangeNotice = lazy(() =>
  import('./LegalChangeNotice').catch(
    (error: unknown): LegalChangeNoticeModule => {
      reportRejection('legal-change-notice')(error);
      return { default: () => null };
    }
  )
);

function isNoticePeriod(): boolean {
  return (
    LEGAL_NOTICE_UNTIL !== undefined &&
    todayCalendarDate() <= LEGAL_NOTICE_UNTIL
  );
}

export function LegalChangeNoticeLoader(): ReactNode {
  const { user } = useAuth();

  return (
    user &&
    isNoticePeriod() && (
      <Suspense fallback={null}>
        <LegalChangeNotice key={user.id} accountId={user.id} />
      </Suspense>
    )
  );
}

import { lazy, Suspense, type ComponentType, type ReactNode } from 'react';

import { useAuth } from '../../../shared/auth/useAuth';
import { reportRejection } from '../../../shared/observability/reportRejection';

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

export function LegalChangeNoticeLoader(): ReactNode {
  const { user } = useAuth();

  return (
    user && (
      <Suspense fallback={null}>
        <LegalChangeNotice key={user.id} accountId={user.id} />
      </Suspense>
    )
  );
}

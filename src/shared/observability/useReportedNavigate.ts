import { useCallback } from 'react';
import { useNavigate, type NavigateOptions, type To } from 'react-router-dom';

import { reportRejection } from './reportRejection';

export type ReportedNavigate = {
  (to: To, options?: NavigateOptions): void;
  (delta: number): void;
};

export function useReportedNavigate(section: string): ReportedNavigate {
  const navigate = useNavigate();

  return useCallback<ReportedNavigate>(
    (to: To | number, options?: NavigateOptions): void => {
      const navigation =
        typeof to === 'number' ? navigate(to) : navigate(to, options);
      Promise.resolve(navigation).catch(reportRejection(section));
    },
    [navigate, section]
  );
}

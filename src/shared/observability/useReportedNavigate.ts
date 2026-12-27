import { useCallback } from 'react';
import { useNavigate, type NavigateOptions, type To } from 'react-router-dom';

import { reportRejection } from './reportRejection';

export type ReportedNavigate = {
  (to: To, options?: NavigateOptions): void;
  (delta: number): void;
};

export type SettledNavigate = (
  to: To,
  options?: NavigateOptions
) => Promise<void>;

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

export function useSettledNavigate(section: string): SettledNavigate {
  const navigate = useNavigate();

  return useCallback<SettledNavigate>(
    async (to, options) => {
      try {
        await navigate(to, { ...options, flushSync: true });
      } catch (error) {
        reportRejection(section)(error);
      }
    },
    [navigate, section]
  );
}

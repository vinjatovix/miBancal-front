import type { ReactNode } from 'react';
import { Outlet, useLocation } from 'react-router-dom';

import { LegalLinks } from '../../components/legal/LegalLinks/LegalLinks';

export default function AuthLayout(): ReactNode {
  const { pathname } = useLocation();
  const openInNewTab = pathname === '/login' || pathname === '/register';

  return (
    <>
      <Outlet />
      <footer className="auth-legal-footer">
        <LegalLinks openInNewTab={openInNewTab} />
      </footer>
    </>
  );
}

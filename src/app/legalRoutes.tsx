import type { RouteObject } from 'react-router-dom';

import { LEGAL_DOCUMENTS } from '../shared/legal/legalDocuments';

export function legalRoutes(): RouteObject[] {
  return LEGAL_DOCUMENTS.map((doc) => ({
    path: doc.path,
    lazy: async () => {
      const [{ default: LegalDocumentPage }, source] = await Promise.all([
        import('../pages/legal/LegalDocumentPage/LegalDocumentPage'),
        doc.loadSource()
      ]);
      return {
        Component: () => <LegalDocumentPage document={doc} source={source} />
      };
    }
  }));
}

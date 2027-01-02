import type { jsPDF } from 'jspdf';

import { t } from '../../../i18n/core/t';
import '../../../i18n/messages/gardenPdf';
import { PAGE_MARGIN_MM } from '../utils/pdfGeometry';
import { applyTextStyle } from '../utils/pdfText';
import { FONT_SIZE_LABEL_PT, PDF_INK_MUTED } from '../utils/pdfTheme';

const BASELINE_FROM_EDGE_MM = PAGE_MARGIN_MM - 2;

export function renderPageNumbers(doc: jsPDF): void {
  const total = doc.getNumberOfPages();
  for (let current = 1; current <= total; current += 1) {
    doc.setPage(current);
    applyTextStyle(doc, { sizePt: FONT_SIZE_LABEL_PT, color: PDF_INK_MUTED });
    doc.text(
      t('gardenPdf.page_number', { current, total }),
      doc.internal.pageSize.getWidth() / 2,
      doc.internal.pageSize.getHeight() - BASELINE_FROM_EDGE_MM,
      { align: 'center' }
    );
  }
}

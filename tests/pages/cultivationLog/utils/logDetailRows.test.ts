import { describe, expect, it } from 'vitest';

import '../../../../src/i18n/messages/cultivationLog';
import { detailRowsOf } from '../../../../src/pages/cultivationLog/utils/logDetailRows';
import { buildAnomalySummary } from '../../../fixtures/anomalies/buildAnomalySummary';
import { buildTreatmentEntry } from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import {
  buildLogCatalog,
  buildLogNames,
  NETTLE
} from '../../../fixtures/cultivationLog/buildLogNames';

const INPUT_SLUG = 'jabón potásico';
const ANOMALY_SLUG = 'araña roja';

describe('detailRowsOf', () => {
  it('links the garden input and the anomaly by their slugs', () => {
    const entry = buildTreatmentEntry({
      details: {
        target: 'pest',
        product: { gardenInputSlug: INPUT_SLUG },
        anomalySlug: ANOMALY_SLUG
      }
    });
    const names = buildLogNames({
      gardenInputs: buildLogCatalog([{ ...NETTLE, slug: INPUT_SLUG }]),
      anomalies: buildLogCatalog([buildAnomalySummary({ slug: ANOMALY_SLUG })])
    });

    const links = detailRowsOf(entry, names).flatMap(({ labelKey, href }) =>
      href ? [[labelKey, href]] : []
    );

    expect(links).toEqual([
      [
        'cultivationLog.entry.labels.product',
        '/garden-inputs/jab%C3%B3n%20pot%C3%A1sico'
      ],
      ['cultivationLog.entry.labels.anomaly', '/anomalies/ara%C3%B1a%20roja']
    ]);
  });
});

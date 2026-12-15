import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import '../../../../../../src/i18n/messages/anomalyOutlook';
import OutlookCardAffectedCrops from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/OutlookCardAffectedCrops';
import {
  NO_CROP_CONTEXT,
  type OutlookCropContext
} from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/threatenedCropsView';
import { buildOutlookCrop } from '../../../../../fixtures/locations/buildAnomalyOutlook';

const NORTH_BED_CROP = buildOutlookCrop({ bedId: 'bed-north' });
const CONTEXT: OutlookCropContext = {
  ...NO_CROP_CONTEXT,
  bedsById: new Map([
    ['bed-north', { name: 'Bancal Norte' }],
    ['bed-south', { name: 'Bancal Sur' }]
  ])
};

describe('OutlookCardAffectedCrops', () => {
  it('lists the threatened crops under their bed', () => {
    render(
      <OutlookCardAffectedCrops
        affectedCrops={[NORTH_BED_CROP]}
        context={CONTEXT}
      />
    );

    expect(
      within(
        screen.getByRole('list', { name: 'Cultivos amenazados' })
      ).getByText('Bancal Norte')
    ).toBeVisible();
  });

  it.each([
    [
      'no crop of the location',
      'No amenaza a ninguno de tus cultivos vivos',
      [],
      null
    ],
    [
      'only crops of another bed',
      'No amenaza a los cultivos de este bancal',
      [NORTH_BED_CROP],
      'bed-south'
    ]
  ])(
    'in the whole area, when it threatens %s, explains «%s»',
    (_case, note, affectedCrops, filterBedId) => {
      render(
        <OutlookCardAffectedCrops
          affectedCrops={affectedCrops}
          context={{ ...CONTEXT, filterBedId }}
        />
      );

      expect(screen.getByText(note)).toBeVisible();
    }
  );

  it('says nothing in my crops when none of them is threatened', () => {
    const { container } = render(
      <OutlookCardAffectedCrops
        affectedCrops={[]}
        context={{ ...CONTEXT, scope: 'crops' }}
      />
    );

    expect(container).toBeEmptyDOMElement();
  });
});

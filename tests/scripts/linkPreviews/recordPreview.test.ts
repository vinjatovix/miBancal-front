import { describe, expect, it } from 'vitest';

import {
  familyPreview,
  illustratedPreview,
  plantPreview
} from '../../../scripts/linkPreviews/recordPreview';
import { buildPlant } from '../../fixtures/plants/buildPlant';

const ID = 'record-1';

describe('record previews', () => {
  it('presents a plant with its names, its calendar and its photo', () => {
    const { identity, phenology } = buildPlant();
    const preview = plantPreview({
      id: ID,
      identity: {
        ...identity,
        name: { ...identity.name, primary: 'tomate' },
        scientificName: 'solanum lycopersicum'
      },
      phenology: {
        ...phenology,
        sowing: { ...phenology.sowing, months: [3] }
      },
      image: { url: 'https://images.test/tomate.jpg' }
    });

    expect(preview).toMatchObject({
      name: 'Tomate (Solanum lycopersicum)',
      imageUrl: 'https://images.test/tomate.jpg'
    });
    expect(preview?.description).toContain('Siembra: marzo.');
  });

  it('presents a family without a photo', () => {
    expect(
      familyPreview({
        id: ID,
        name: 'solanáceas',
        shortDescription: 'Tomates y pimientos.'
      })
    ).toEqual({ name: 'Solanáceas', description: 'Tomates y pimientos.' });
  });

  it('presents a pest with its first photo', () => {
    expect(
      illustratedPreview({
        id: ID,
        name: 'pulgón',
        description: 'Chupa la savia.',
        resources: [
          { type: 'video', url: 'https://videos.test/1' },
          { type: 'image', url: 'https://images.test/1.jpg' },
          { type: 'image', url: 'https://images.test/2.jpg' }
        ]
      })
    ).toEqual({
      name: 'Pulgón',
      description: 'Chupa la savia.',
      imageUrl: 'https://images.test/1.jpg'
    });
  });

  it('presents a record that only has a name', () => {
    expect(illustratedPreview({ id: ID, name: 'purín' })).toEqual({
      name: 'Purín',
      description: '',
      imageUrl: undefined
    });
  });

  it.each([plantPreview, familyPreview, illustratedPreview])(
    'has no preview for a record without a name',
    (previewOf) => {
      expect(previewOf({ id: ID })).toBeUndefined();
    }
  );
});

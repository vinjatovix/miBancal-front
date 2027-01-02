import {
  plantMetadataDescription,
  plantMetadataName
} from '../../src/pages/plants/utils/plantMetadata.ts';
import { capitalizeFirstLetter } from '../../src/shared/utils/capitalizeFirstLetter.ts';
import type { ListedRecord } from '../sitemap/listingPage.ts';

const IMAGE_RESOURCE = 'image';

export interface RecordPreview {
  readonly name: string;
  readonly description: string;
  readonly imageUrl?: string;
}

export interface PagePreview extends RecordPreview {
  readonly path: string;
}

export type PreviewOf = (record: ListedRecord) => RecordPreview | undefined;

export const plantPreview: PreviewOf = ({ identity, phenology, image }) =>
  identity?.name?.primary
    ? {
        name: plantMetadataName({ identity }),
        description: plantMetadataDescription({ identity, phenology }),
        imageUrl: image?.url
      }
    : undefined;

export const familyPreview: PreviewOf = ({ name, shortDescription }) =>
  name
    ? {
        name: capitalizeFirstLetter(name),
        description: shortDescription ?? ''
      }
    : undefined;

export const illustratedPreview: PreviewOf = ({
  name,
  description,
  resources
}) =>
  name
    ? {
        name: capitalizeFirstLetter(name),
        description: description ?? '',
        imageUrl: resources?.find(({ type }) => type === IMAGE_RESOURCE)?.url
      }
    : undefined;

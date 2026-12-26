const STUB_PLANT_COUNT = 101;
const PLANT_WITHOUT_SLUG = 1;

export interface CatalogStubResponse {
  readonly status: number;
  readonly body: unknown;
}

function stubPlant(position: number) {
  const number = `${position}`.padStart(3, '0');
  return {
    id: `stub-plant-id-${number}`,
    ...(position !== PLANT_WITHOUT_SLUG && {
      slug: `stub-plant-${number}`
    }),
    likesCount: 0,
    identity: {
      name: { primary: `Stub plant ${number}` },
      scientificName: `Planta stub ${number}`,
      family: 'Stub family'
    },
    traits: {
      lifecycle: 'annual',
      size: { height: { min: 10, max: 20 }, spread: { min: 10, max: 20 } },
      spacingCm: { min: 10, max: 20 }
    },
    phenology: { flowering: { months: [5] }, harvest: { months: [7] } },
    image: { url: 'https://example.test/plant.png' }
  };
}

const STUB_LISTINGS: Readonly<Record<string, readonly unknown[]>> = {
  '/api/v1/plants': Array.from({ length: STUB_PLANT_COUNT }, (_, index) =>
    stubPlant(index + 1)
  ),
  '/api/v1/families': [
    { id: '5d0f7c1e-3b52-4c55-9a35-0f6f3f1c2a01', slug: 'Stub Liliáceas' }
  ],
  '/api/v1/anomalies': [
    { id: '5d0f7c1e-3b52-4c55-9a35-0f6f3f1c2a02', slug: 'stub-anomaly' }
  ],
  '/api/v1/garden-inputs': [
    { id: '5d0f7c1e-3b52-4c55-9a35-0f6f3f1c2a03', slug: 'stub-garden-input' }
  ]
};

export function catalogStubResponse(url: URL): CatalogStubResponse {
  const records = STUB_LISTINGS[url.pathname];
  if (!records) return { status: 404, body: { message: 'Not Found' } };
  const page = Number(url.searchParams.get('pagination[page]'));
  const limit = Number(url.searchParams.get('pagination[limit]'));
  return {
    status: 200,
    body: {
      data: records.slice((page - 1) * limit, page * limit),
      pagination: {
        page,
        limit,
        totalPages: Math.ceil(records.length / limit),
        totalItems: records.length
      }
    }
  };
}

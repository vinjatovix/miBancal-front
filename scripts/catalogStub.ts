const STUB_PLANT_COUNT = 101;
const RANGE = { min: 1, max: 2 };

export interface CatalogStubResponse {
  readonly status: number;
  readonly body: unknown;
}

function stubPlant(position: number) {
  const number = `${position}`.padStart(3, '0');
  return {
    id: `stub-plant-id-${number}`,
    slug: `stub-plant-${number}`,
    identity: {
      name: { primary: `planta de prueba ${number}` },
      scientificName: 'planta "ficticia" & cía',
      family: 'stub-family'
    },
    phenology: {
      sowing: {
        seedsPerHole: RANGE,
        germinationDays: RANGE,
        months: [3, 4],
        methods: { direct: { depthCm: RANGE } }
      },
      flowering: { months: [5] },
      harvest: { months: [7] }
    },
    image: {
      url: `https://images.example.test/plant.jpg?id=${number}&size=960`
    }
  };
}

const STUB_LISTINGS: Readonly<Record<string, readonly unknown[]>> = {
  '/api/v1/plants': Array.from({ length: STUB_PLANT_COUNT }, (_, index) =>
    stubPlant(index + 1)
  ),
  '/api/v1/families': [
    {
      id: '5d0f7c1e-3b52-4c55-9a35-0f6f3f1c2a01',
      slug: 'Stub Liliáceas',
      name: 'liliáceas de prueba',
      scientificName: 'Liliaceae',
      shortDescription: 'Familia de prueba.'
    }
  ],
  '/api/v1/anomalies': [
    {
      id: '5d0f7c1e-3b52-4c55-9a35-0f6f3f1c2a02',
      slug: 'stub-anomaly',
      name: 'pulgón de prueba',
      description: 'Plaga de prueba.',
      resources: [
        { type: 'video', url: 'https://videos.example.test/1' },
        { type: 'image', url: 'https://images.example.test/anomaly.jpg' }
      ]
    }
  ],
  '/api/v1/garden-inputs': [
    {
      id: '5d0f7c1e-3b52-4c55-9a35-0f6f3f1c2a03',
      slug: 'stub-garden-input',
      name: 'purín de prueba'
    }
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

const CURSOR_PREVIEW_PLANTS: Readonly<
  Record<string, { readonly name: string; readonly spacingMin: number }>
> = {
  'plant-1': { name: 'Tomate Corazón de Buey', spacingMin: 40 },
  'plant-2': { name: 'Albahaca', spacingMin: 20 },
  'plant-3': { name: 'Pimiento', spacingMin: 30 }
};

export function buildCursorPreviewPlant(id: string) {
  const plant = CURSOR_PREVIEW_PLANTS[id];
  return {
    id,
    identity: { name: { primary: plant?.name ?? id } },
    traits: { spacingCm: { min: plant?.spacingMin ?? 20 } },
    phenology: { sowing: { seedsPerHole: { min: 2 } } }
  };
}

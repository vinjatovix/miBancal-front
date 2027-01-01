export const TOUCH_SHEETS = {
  catalog: 'catalog',
  unplacedCrops: 'unplacedCrops',
  unplacedItems: 'unplacedItems',
  layers: 'layers',
  selectionActions: 'selectionActions'
} as const;

export type TouchSheet = (typeof TOUCH_SHEETS)[keyof typeof TOUCH_SHEETS];

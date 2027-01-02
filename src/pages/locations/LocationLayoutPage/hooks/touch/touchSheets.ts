export const TOUCH_SHEETS = {
  catalog: 'catalog',
  newCrop: 'newCrop',
  unplacedCrops: 'unplacedCrops',
  unplacedItems: 'unplacedItems',
  layers: 'layers',
  help: 'help',
  selectionActions: 'selectionActions'
} as const;

export type TouchSheet = (typeof TOUCH_SHEETS)[keyof typeof TOUCH_SHEETS];

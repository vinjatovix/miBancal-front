export const CONTEXT_PANEL_VARIANTS = {
  palette: 'palette',
  cropDetails: 'cropDetails',
  tray: 'tray',
  unplacedCrops: 'unplacedCrops',
  layers: 'layers',
  help: 'help',
  newCrop: 'newCrop',
  selectionActions: 'selectionActions',
  properties: 'properties',
  none: 'none'
} as const;

export type ContextPanelVariant =
  (typeof CONTEXT_PANEL_VARIANTS)[keyof typeof CONTEXT_PANEL_VARIANTS];

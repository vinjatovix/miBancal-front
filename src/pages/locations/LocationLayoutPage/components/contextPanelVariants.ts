export const CONTEXT_PANEL_VARIANTS = {
  palette: 'palette',
  tray: 'tray',
  properties: 'properties',
  none: 'none'
} as const;

export type ContextPanelVariant =
  (typeof CONTEXT_PANEL_VARIANTS)[keyof typeof CONTEXT_PANEL_VARIANTS];

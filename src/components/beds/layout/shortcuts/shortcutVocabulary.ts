export const LAYOUT_SHORTCUT_IDS = {
  readMode: 'readMode',
  positionMode: 'positionMode',
  plantsMode: 'plantsMode',
  fitToView: 'fitToView',
  save: 'save',
  undo: 'undo',
  redo: 'redo',
  escape: 'escape',
  readAnomalies: 'readAnomalies',
  rotateBed: 'rotateBed',
  unplaceBed: 'unplaceBed',
  editBed: 'editBed',
  duplicateBed: 'duplicateBed',
  bedAnomalies: 'bedAnomalies',
  deleteBed: 'deleteBed',
  editGreenhouse: 'editGreenhouse',
  rotateGreenhouse: 'rotateGreenhouse',
  unplaceGreenhouse: 'unplaceGreenhouse',
  deleteGreenhouse: 'deleteGreenhouse',
  moveFocusedBed: 'moveFocusedBed',
  turnBack: 'turnBack',
  turnForward: 'turnForward',
  rotateFocusedGreenhouse: 'rotateFocusedGreenhouse',
  selectTool: 'selectTool',
  brushTool: 'brushTool',
  createReminder: 'createReminder',
  transplantCrops: 'transplantCrops',
  retireCrops: 'retireCrops',
  duplicateCrops: 'duplicateCrops',
  deleteCrops: 'deleteCrops',
  individualBrush: 'individualBrush',
  individualPattern: 'individualPattern',
  singleRowPattern: 'singleRowPattern',
  doubleRowPattern: 'doubleRowPattern',
  staggeredPattern: 'staggeredPattern',
  duplicateBrushCrops: 'duplicateBrushCrops'
} as const;

export type LayoutShortcutId =
  (typeof LAYOUT_SHORTCUT_IDS)[keyof typeof LAYOUT_SHORTCUT_IDS];

export const SHORTCUT_SCOPES = {
  modes: 'modes',
  fit: 'fit',
  save: 'save',
  history: 'history',
  readBed: 'read-bed',
  positionBed: 'position-bed',
  positionGreenhouse: 'position-greenhouse',
  tools: 'tools',
  select: 'select',
  selectedCrops: 'selected-crops',
  brushPatterns: 'brush-patterns',
  brushCrops: 'brush-crops',
  escape: 'escape',
  focusedBed: 'focused-bed',
  focusedGreenhouse: 'focused-greenhouse'
} as const;

export type ShortcutScope =
  (typeof SHORTCUT_SCOPES)[keyof typeof SHORTCUT_SCOPES];

export const SHORTCUT_GROUPS = {
  plan: 'plan',
  read: 'read',
  positionBed: 'positionBed',
  positionGreenhouse: 'positionGreenhouse',
  positionFocus: 'positionFocus',
  plants: 'plants',
  select: 'select',
  brush: 'brush'
} as const;

export type ShortcutGroup =
  (typeof SHORTCUT_GROUPS)[keyof typeof SHORTCUT_GROUPS];

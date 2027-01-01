export const MODE_NAMES = {
  read: 'Ver',
  position: 'Bancales',
  plants: 'Cultivos'
} as const;

export type ModeName = (typeof MODE_NAMES)[keyof typeof MODE_NAMES];

import { nextHighlightedIndex } from '../../../../../../src/pages/plants/components/PlantForm/utils/anomalyPickerNavigation';

describe('nextHighlightedIndex', () => {
  it.each([
    ['ArrowDown', -1, 3, 0],
    ['ArrowDown', 2, 3, 0],
    ['ArrowUp', 0, 3, 2],
    ['ArrowUp', 2, 3, 1],
    ['Home', 1, 3, 1],
    ['ArrowDown', 0, 0, -1]
  ])('moves %s from %d with %d options to %d', (key, current, count, next) => {
    expect(nextHighlightedIndex(key, current, count)).toBe(next);
  });
});

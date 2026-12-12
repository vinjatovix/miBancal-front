import { normalizeSearchText } from '../normalizeSearchText';
import { MAX_BED_NAME_LENGTH } from './bedDuplicationTypes';

const FIRST_COPY_NUMBER = 2;

function copyName(base: string, number: number): string {
  const suffix = ` ${number}`;
  const room = MAX_BED_NAME_LENGTH - suffix.length;
  return `${base.slice(0, room).trimEnd()}${suffix}`;
}

export function nextCopyNames(
  base: string,
  takenNames: readonly string[],
  count: number
): readonly string[] {
  const taken = new Set(takenNames.map(normalizeSearchText));
  const names: string[] = [];
  let number = FIRST_COPY_NUMBER;
  while (names.length < count) {
    const name = copyName(base, number);
    const key = normalizeSearchText(name);
    number += 1;
    if (taken.has(key)) continue;
    taken.add(key);
    names.push(name);
  }
  return names;
}

export function nextFreeCopyName(
  base: string,
  takenNames: readonly string[]
): string {
  return nextCopyNames(base, takenNames, 1)[0];
}

import { readFileSync } from 'node:fs';

export function readPlanStyles(names: readonly string[]): readonly string[] {
  return names.map((name) =>
    readFileSync(`src/components/beds/layout/${name}`, 'utf8')
  );
}

export function styleOf(
  styles: readonly string[],
  groupClasses: readonly string[],
  shapeClass: string
): CSSStyleDeclaration {
  const sheet = document.createElement('style');
  sheet.textContent = styles.join('\n');
  document.head.append(sheet);
  document.body.innerHTML = `<svg><g class="${groupClasses.join(' ')}"><circle class="${shapeClass}" /></g></svg>`;
  return getComputedStyle(document.querySelector('circle')!);
}

export function property(style: CSSStyleDeclaration, name: string): string {
  return style.getPropertyValue(name);
}

export function clearPlanStyles(): void {
  document.head.innerHTML = '';
  document.body.innerHTML = '';
}

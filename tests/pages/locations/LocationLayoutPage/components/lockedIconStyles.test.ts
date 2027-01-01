import { readFileSync } from 'node:fs';

import { afterEach, describe, expect, it } from 'vitest';

const ACTIVE_OPACITY = '1';
const LOCKED_OPACITY = '0.5';
const ICON_BUTTONS = [
  {
    className: 'layout-catalog-reopen__cancel',
    path: 'src/pages/locations/LocationLayoutPage/locationLayoutPage.css'
  },
  {
    className: 'layout-selected-bed-action-bar__button',
    path: 'src/components/beds/layout/layoutSelectedBedActionBar.css'
  },
  {
    className: 'layout-selection-action-bar__button',
    path: 'src/components/beds/layout/layoutSelectionActionBar.css'
  }
] as const;

describe.each(ICON_BUTTONS)(
  'color icon of $className',
  ({ className, path }) => {
    afterEach(() => {
      document.head.innerHTML = '';
      document.body.innerHTML = '';
    });

    it('looks different while its button is locked', () => {
      const sheet = document.createElement('style');
      sheet.textContent = readFileSync(path, 'utf8');
      document.head.append(sheet);
      document.body.innerHTML = `<button class="${className}"></button>`;
      const button = document.querySelector('button')!;
      const opacity = () => getComputedStyle(button).opacity || ACTIVE_OPACITY;

      expect(opacity()).toBe(ACTIVE_OPACITY);
      button.setAttribute('aria-disabled', 'true');
      expect(opacity()).toBe(LOCKED_OPACITY);
    });
  }
);

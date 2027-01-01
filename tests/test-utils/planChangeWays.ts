import { buildGreenhouseSummary } from '../fixtures/locations/buildGreenhouse';
import { buildInteractionGarden } from '../fixtures/locations/buildInteractionGarden';
import { buildUnplacedBed } from '../fixtures/locations/buildLocationLayout';
import { fireEvent, screen } from '@testing-library/react';

import { cardDay, loadedCardDay } from './cropDetailsPage';
import {
  dropPlantAt,
  groundBed,
  moveTo,
  namedButton,
  pepperCrop,
  press,
  release,
  selectPepper,
  showCatalog,
  startPlacing,
  showUnplacedCrops,
  startCatalogDrag,
  tapAt,
  TOOL_NAMES,
  type openInteractionPage
} from './layoutInteractionPage';
import { pressKey } from './layoutOutcome';
import { SOWING_DAYS } from './sowingDayPage';

type User = Awaited<ReturnType<typeof openInteractionPage>>['user'];

export interface ChangeWay {
  readonly name: string;
  readonly prepare?: (user: User) => Promise<void> | void;
  readonly change: (user: User) => unknown;
}

export const POSITION_GARDEN = buildInteractionGarden({
  greenhouses: [
    buildGreenhouseSummary({
      id: 'house-1',
      name: 'Norte',
      position: { x: 500, y: 0 }
    })
  ],
  unplacedBeds: [buildUnplacedBed({ name: 'Suelto' })]
});

const LOCKED_FIELD = ':disabled, [readonly]';
export const EMPTY_FLOOR = { x: 900, y: 900 };
const FIRST_HOLE = { x: 90, y: 220 };
const SECOND_HOLE = { x: 90, y: 100 };
const BASIL = { name: 'Albahaca', id: 'plant-2' };

function drag(
  target: HTMLElement,
  from: { readonly x: number; readonly y: number },
  to: { readonly x: number; readonly y: number }
): void {
  press(from, target);
  moveTo(to, target);
  release(to, target);
}

function fillAsPerson(field: HTMLElement, value: string): void {
  if (field.matches(LOCKED_FIELD)) return;
  fireEvent.change(field, { target: { value } });
}

function undo(): void {
  pressKey('z', { ctrlKey: true });
}

function redo(): void {
  pressKey('z', { ctrlKey: true, shiftKey: true });
}

async function chooseSelect(user: User): Promise<void> {
  await user.click(namedButton(TOOL_NAMES.select));
}

export async function sowBasil(user: User): Promise<void> {
  await showCatalog(user);
  await user.click(namedButton(`Sembrar ${BASIL.name}`));
  await startPlacing(user);
  await user.click(namedButton('Individual'));
  tapAt(FIRST_HOLE);
}

export function sowSecondBasil(): void {
  tapAt(SECOND_HOLE);
}

export const SOWING_WAYS: readonly ChangeWay[] = [
  { name: 'sows with the brush', change: sowSecondBasil },
  {
    name: 'drags a crop',
    prepare: chooseSelect,
    change: () => drag(pepperCrop(), { x: 50, y: 50 }, { x: 90, y: 60 })
  },
  {
    name: 'selects with a box',
    prepare: chooseSelect,
    change: () => {
      press({ x: 10, y: 10 });
      moveTo({ x: 90, y: 90 });
      release({ x: 90, y: 90 });
    }
  },
  {
    name: 'drops a plant from the catalog',
    prepare: chooseSelect,
    change: () => {
      startCatalogDrag(BASIL.name, BASIL.id);
      dropPlantAt(SECOND_HOLE, BASIL.id);
    }
  },
  {
    name: 'removes the selection with Delete',
    prepare: selectPepper,
    change: () => pressKey('Delete')
  },
  {
    name: 'duplicates the selection with Ctrl+D',
    prepare: selectPepper,
    change: () => pressKey('d', { ctrlKey: true })
  },
  {
    name: 'duplicates the selection with Cmd+D',
    prepare: selectPepper,
    change: () => pressKey('d', { metaKey: true })
  },
  { name: 'undoes a sowing', change: undo },
  {
    name: 'redoes a sowing',
    prepare: () => {
      sowSecondBasil();
      undo();
    },
    change: redo
  },
  { name: 'reads with 1', change: () => pressKey('1') },
  { name: 'positions with 2', change: () => pressKey('2') },
  { name: 'takes the select tool with V', change: () => pressKey('v') },
  {
    name: 'takes the brush with B',
    prepare: chooseSelect,
    change: () => pressKey('b')
  },
  {
    name: 'changes the status of a crop',
    prepare: selectPepper,
    change: () => {
      const status = screen.getByRole('combobox', { name: /^Estado de/ });
      fillAsPerson(status, 'harvested');
    }
  },
  {
    name: 'corrects the sowing day in the card',
    prepare: async (user) => {
      await selectPepper(user);
      await loadedCardDay();
    },
    change: async (user) => {
      fillAsPerson(cardDay(), SOWING_DAYS.threeWeeksAgo);
      await user.click(namedButton(/^Limpiar/));
    }
  },
  {
    name: 'places a crop without a spot',
    prepare: async (user) => {
      await chooseSelect(user);
      await showUnplacedCrops(user);
    },
    change: async (user) => {
      await user.click(namedButton(`Seleccionar ${BASIL.name}`));
      tapAt(SECOND_HOLE);
    }
  }
];

function seedbed(): HTMLElement {
  return namedButton(/^Bancal Semillero,/);
}

export function greenhouse(): HTMLElement {
  return namedButton(/^Invernadero Norte/);
}

export function dragGroundBed(): void {
  drag(groundBed(), { x: 60, y: 60 }, { x: 60, y: 400 });
}

function dragSeedbed(): void {
  drag(seedbed(), { x: 210, y: 10 }, { x: 210, y: 300 });
}

async function selectGreenhouse(user: User): Promise<void> {
  greenhouse().focus();
  await user.keyboard('{Enter}');
  greenhouse().blur();
}

export const POSITION_WAYS: readonly ChangeWay[] = [
  { name: 'drags a bed', change: dragSeedbed },
  {
    name: 'moves a bed with the arrows',
    change: () => pressKey('ArrowRight', { shiftKey: true }, groundBed())
  },
  { name: 'rotates a bed', change: () => pressKey('r') },
  { name: 'takes a bed off the plan', change: () => pressKey('u') },
  {
    name: 'places a bed from the tray',
    change: (user) =>
      user.click(namedButton('Colocar el bancal Suelto en el plano'))
  },
  {
    name: 'drags a greenhouse',
    change: () => drag(greenhouse(), { x: 510, y: 10 }, { x: 700, y: 10 })
  },
  {
    name: 'rotates a greenhouse',
    prepare: selectGreenhouse,
    change: () => pressKey('r')
  },
  {
    name: 'takes a greenhouse off the plan',
    prepare: selectGreenhouse,
    change: () => pressKey('u')
  },
  {
    name: 'turns a bed with the compass',
    change: () => pressKey('ArrowUp', {}, screen.getByRole('spinbutton'))
  },
  {
    name: 'turns the north with the compass',
    prepare: () => tapAt(EMPTY_FLOOR),
    change: () => pressKey('ArrowUp', {}, screen.getByRole('spinbutton'))
  },
  { name: 'undoes a move', change: undo },
  {
    name: 'redoes a move',
    prepare: () => {
      dragSeedbed();
      undo();
    },
    change: redo
  },
  { name: 'reads with 1', change: () => pressKey('1') },
  { name: 'sows with 3', change: () => pressKey('3') }
];

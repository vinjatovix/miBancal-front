import { screen, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import { expect } from 'vitest';

import { ORIGIN_NOTICE_KINDS } from '../../src/components/beds/layout/CropOriginFields/cropOriginNotices';

export const ORIGIN_QUESTION = '¿De dónde viene?';

export const ORIGIN_NAMES = {
  seed: 'Semilla, sembrada en el huerto',
  boughtSeedling: 'Plantón de vivero',
  other: 'Otro (esqueje, regalo, ya estaba)'
} as const;

export const ORIGIN_TEXTS = {
  logsSowing: 'Al guardar se anota en el cuaderno.',
  logsInFirstBed:
    'Al guardar se anota en el cuaderno, en el bancal donde empezó.',
  leavesLog: 'Al guardar, su siembra saldrá del cuaderno.',
  leavesPlantingLog:
    'Si su plantación ya está en el cuaderno, saldrá de él al guardar.',
  waitsPlanting:
    'Cuando llegue el día, pulsa «Ya lo he plantado» para anotarlo en el cuaderno.',
  removesLot: 'Al guardar se quitará el lote de semillas.',
  blockedFuture: 'No disponible: el día de siembra aún no ha llegado.',
  blockedHole: 'No disponible: se sembró en un golpe.',
  blockedArrival: 'No disponible: un cultivo recibido conserva su origen.',
  seedlingInHole: 'Una semilla de un golpe no puede ser un plantón de vivero'
} as const;

export const ORIGIN_NOTICES = {
  logsSowing: {
    kind: ORIGIN_NOTICE_KINDS.logsSowing,
    text: ORIGIN_TEXTS.logsSowing
  },
  logsInFirstBed: {
    kind: ORIGIN_NOTICE_KINDS.logsSowing,
    text: ORIGIN_TEXTS.logsInFirstBed
  },
  leavesLog: {
    kind: ORIGIN_NOTICE_KINDS.leavesLog,
    text: ORIGIN_TEXTS.leavesLog
  },
  logsPlanting: {
    kind: ORIGIN_NOTICE_KINDS.logsPlanting,
    text: ORIGIN_TEXTS.logsSowing
  },
  logsPlantingInFirstBed: {
    kind: ORIGIN_NOTICE_KINDS.logsPlanting,
    text: ORIGIN_TEXTS.logsInFirstBed
  },
  leavesPlantingLog: {
    kind: ORIGIN_NOTICE_KINDS.leavesPlantingLog,
    text: ORIGIN_TEXTS.leavesPlantingLog
  },
  waitsPlanting: {
    kind: ORIGIN_NOTICE_KINDS.waitsPlanting,
    text: ORIGIN_TEXTS.waitsPlanting
  },
  removesLot: {
    kind: ORIGIN_NOTICE_KINDS.removesLot,
    text: ORIGIN_TEXTS.removesLot
  }
} as const;

export type OriginName = (typeof ORIGIN_NAMES)[keyof typeof ORIGIN_NAMES];

export function originQuestion(): HTMLElement {
  return screen.getByRole('radiogroup', { name: ORIGIN_QUESTION });
}

export function queryOriginQuestion(): HTMLElement | null {
  return screen.queryByRole('radiogroup', { name: ORIGIN_QUESTION });
}

export function originOption(name: OriginName): HTMLElement {
  return within(originQuestion()).getByRole('radio', { name });
}

export async function chooseOrigin(
  user: UserEvent,
  name: OriginName
): Promise<void> {
  await user.click(originOption(name));
}

export function expectSeveralOrigins(): void {
  for (const name of Object.values(ORIGIN_NAMES)) {
    expect(originOption(name)).not.toBeChecked();
  }
  expect(originQuestion()).toHaveAccessibleDescription('Varios valores');
}

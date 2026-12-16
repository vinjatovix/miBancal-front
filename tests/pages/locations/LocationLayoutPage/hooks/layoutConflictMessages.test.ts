import { describe, expect, it } from 'vitest';

import {
  environmentChangedMessage,
  ruleConflictMessage
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutConflictMessages';

const NAMES: Record<string, string> = {
  b1: 'Tomates',
  b2: 'Lechugas',
  g1: 'Norte',
  g2: 'Sur'
};

function nameOf(id: string): string {
  return NAMES[id] ?? id;
}

describe('ruleConflictMessage', () => {
  it('names both beds of a bed overlap', () => {
    expect(
      ruleConflictMessage(
        { cause: 'bedOverlap', bedId: 'b1', otherBedId: 'b2' },
        nameOf
      )
    ).toBe(
      'Los bancales Tomates, Lechugas se solapan. Revisa su posición; los cambios siguen pendientes.'
    );
  });

  it('names both greenhouses of a greenhouse overlap', () => {
    expect(
      ruleConflictMessage(
        {
          cause: 'greenhouseOverlap',
          greenhouseId: 'g1',
          otherGreenhouseId: 'g2'
        },
        nameOf
      )
    ).toBe('Los invernaderos «Norte» y «Sur» se solapan.');
  });

  it('names the bed and the greenhouse of a wall crossing', () => {
    expect(
      ruleConflictMessage(
        { cause: 'structureBoundary', bedId: 'b1', greenhouseId: 'g1' },
        nameOf
      )
    ).toBe(
      'El bancal «Tomates» cruza la pared del invernadero «Norte». Mételo entero dentro o sácalo entero fuera.'
    );
  });
});

describe('environmentChangedMessage', () => {
  it('uses the singular form for one bed', () => {
    expect(environmentChangedMessage([{ id: 'b1', name: 'Tomates' }])).toBe(
      'El bancal «Tomates» pasa a «Invernadero».'
    );
  });

  it('uses the plural form for two beds', () => {
    expect(
      environmentChangedMessage([
        { id: 'b1', name: 'Tomates' },
        { id: 'b2', name: 'Lechugas' }
      ])
    ).toBe('2 bancales pasan a «Invernadero»: Tomates, Lechugas.');
  });

  it('returns null without changes', () => {
    expect(environmentChangedMessage([])).toBeNull();
  });
});

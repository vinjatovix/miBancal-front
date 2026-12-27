import { describe, expect, it, vi } from 'vitest';

import '../../../../../src/i18n/messages/beds';
import { announceStrokeResult } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/brushStrokeFeedback';

function announce(plantedCount: number, omittedCount: number) {
  const onAnnounceSuccess = vi.fn();
  const onAnnounceWarning = vi.fn();
  announceStrokeResult(
    { plantedCount, omittedCount },
    plantedCount + omittedCount,
    { onAnnounceSuccess, onAnnounceWarning }
  );
  return { onAnnounceSuccess, onAnnounceWarning };
}

describe('announceStrokeResult', () => {
  it.each([
    [1, 'Se colocó 1 planta'],
    [3, 'Se colocaron 3 plantas']
  ])('confirms a stroke that places its %i crops', (planted, message) => {
    const { onAnnounceSuccess, onAnnounceWarning } = announce(planted, 0);

    expect(onAnnounceSuccess).toHaveBeenCalledExactlyOnceWith(message);
    expect(onAnnounceWarning).not.toHaveBeenCalled();
  });

  it('warns with the placed, total and omitted crops of a partial stroke', () => {
    const { onAnnounceSuccess, onAnnounceWarning } = announce(3, 2);

    expect(onAnnounceWarning).toHaveBeenCalledExactlyOnceWith(
      'Se colocaron 3 de 5 plantas; 2 omitidas por colisión o desbordamiento'
    );
    expect(onAnnounceSuccess).not.toHaveBeenCalled();
  });

  it('warns that nothing was placed when every crop is omitted', () => {
    const { onAnnounceSuccess, onAnnounceWarning } = announce(0, 4);

    expect(onAnnounceWarning).toHaveBeenCalledExactlyOnceWith(
      'No se colocó ninguna planta: todas colisionan o desbordan el bancal'
    );
    expect(onAnnounceSuccess).not.toHaveBeenCalled();
  });
});

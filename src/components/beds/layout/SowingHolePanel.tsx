import { useId, type JSX } from 'react';

import { t } from '../../../i18n/core/t';
import Button from '../../../shared/components/Button/Button';
import { useSeedLot } from '../../../shared/hooks/useSeedLots';
import { seedLotLabel } from '../../../shared/utils/seedLot/seedLotPresentation';
import './sowingHolePanel.css';

export interface SowingHoleSeedItem {
  readonly id: string;
  readonly number: number;
  readonly isSaved: boolean;
}

export interface SowingHolePanelProps {
  readonly count?: number;
  readonly seeds?: readonly SowingHoleSeedItem[];
  readonly seedLotId?: string;
  readonly onRemoveSeed?: (id: string) => void;
  readonly onThinSeed?: (id: string) => void;
}

export default function SowingHolePanel({
  count,
  seeds,
  seedLotId,
  onRemoveSeed,
  onThinSeed
}: SowingHolePanelProps): JSX.Element {
  const lotQuery = useSeedLot(seedLotId);
  const thinDescriptionId = useId();
  const removeDescriptionId = useId();

  const title =
    count !== undefined
      ? `${t('seeds.sowing.panel_title')} (${count})`
      : t('seeds.sowing.lot_label');

  return (
    <section
      className="sowing-hole-panel"
      aria-label={t('seeds.sowing.panel_title')}
    >
      <div className="sowing-hole-panel__header">
        <h3 className="sowing-hole-panel__title">{title}</h3>
        {seedLotId && (
          <div className="sowing-hole-panel__lot">
            {lotQuery.isLoading && (
              <span className="sowing-hole-panel__lot-loading">
                {t('seeds.sowing.lots_loading')}
              </span>
            )}
            {lotQuery.isError && (
              <span className="sowing-hole-panel__lot-unavailable">
                {t('seeds.sowing.lot_unavailable')}
              </span>
            )}
            {lotQuery.data && (
              <span className="sowing-hole-panel__lot-label">
                {seedLotLabel(lotQuery.data)}
              </span>
            )}
          </div>
        )}
      </div>
      {seeds && seeds.length > 0 && (
        <ul className="sowing-hole-panel__list">
          {seeds.map((seed) => (
            <li key={seed.id} className="sowing-hole-panel__item">
              <span className="sowing-hole-panel__seed-name">
                {t('seeds.sowing.seed_row', { number: String(seed.number) })}
              </span>
              <div className="sowing-hole-panel__item-actions">
                {seed.isSaved && (
                  <Button
                    variant="neutral"
                    size="sm"
                    title={t('seeds.sowing.thin_description')}
                    aria-describedby={thinDescriptionId}
                    onClick={() => onThinSeed?.(seed.id)}
                  >
                    {t('seeds.sowing.thin')}
                  </Button>
                )}
                <Button
                  variant="danger"
                  size="sm"
                  title={t('seeds.sowing.remove_mistake_description')}
                  aria-describedby={removeDescriptionId}
                  onClick={() => onRemoveSeed?.(seed.id)}
                >
                  {t('seeds.sowing.remove_mistake')}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <span id={thinDescriptionId} className="sr-only">
        {t('seeds.sowing.thin_description')}
      </span>
      <span id={removeDescriptionId} className="sr-only">
        {t('seeds.sowing.remove_mistake_description')}
      </span>
    </section>
  );
}

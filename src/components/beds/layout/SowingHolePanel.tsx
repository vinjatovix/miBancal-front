import { useId, type JSX, type ReactNode } from 'react';

import { t } from '../../../i18n/core/t';
import LockableActionButton from '../../../shared/components/LockableButton/LockableActionButton';
import { useIsControlLocked } from '../../../shared/hooks/controlLock';
import { useSeedLot } from '../../../shared/hooks/useSeedLots';
import { seedLotLabel } from '../../../shared/utils/seedLot/seedLotPresentation';
import './sowingHolePanel.css';

export interface SowingHoleSeedItem {
  readonly id: string;
  readonly number: number;
  readonly isSaved: boolean;
  readonly isLiving: boolean;
}

export interface SowingHolePanelProps {
  readonly count?: number;
  readonly seeds?: readonly SowingHoleSeedItem[];
  readonly seedLotId?: string;
  readonly onRemoveSeed?: (id: string) => void;
  readonly onThinSeed?: (id: string) => void;
  readonly markedSeedIds?: ReadonlySet<string>;
  readonly onToggleSeed?: (id: string) => void;
  readonly disabled?: boolean;
}

const NO_MARKS: ReadonlySet<string> = new Set();

function canMarkSeed(seed: SowingHoleSeedItem): boolean {
  return seed.isSaved && seed.isLiving;
}

interface SeedListProps {
  readonly isMarkable: boolean;
  readonly children: ReactNode;
}

function SeedList({ isMarkable, children }: SeedListProps): JSX.Element {
  if (!isMarkable) return <>{children}</>;
  return (
    <fieldset className="sowing-hole-panel__seeds">
      <legend className="sr-only">{t('transplant.hole.seeds_group')}</legend>
      {children}
    </fieldset>
  );
}

export default function SowingHolePanel({
  count,
  seeds,
  seedLotId,
  onRemoveSeed,
  onThinSeed,
  markedSeedIds = NO_MARKS,
  onToggleSeed,
  disabled = false
}: SowingHolePanelProps): JSX.Element {
  const isLocked = useIsControlLocked();
  const lotQuery = useSeedLot(seedLotId);
  const thinDescriptionId = useId();
  const removeDescriptionId = useId();
  const hasMarkableSeeds = Boolean(
    onToggleSeed && seeds?.some((seed) => canMarkSeed(seed))
  );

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
        <SeedList isMarkable={hasMarkableSeeds}>
          <ul className="sowing-hole-panel__list">
            {seeds.map((seed) => (
              <li key={seed.id} className="sowing-hole-panel__item">
                {onToggleSeed && canMarkSeed(seed) && (
                  <input
                    type="checkbox"
                    className="sowing-hole-panel__seed-mark"
                    aria-label={t('transplant.hole.seed', {
                      n: String(seed.number)
                    })}
                    disabled={disabled && !isLocked}
                    aria-disabled={isLocked || undefined}
                    checked={markedSeedIds.has(seed.id)}
                    onChange={() => {
                      if (!isLocked) onToggleSeed(seed.id);
                    }}
                  />
                )}
                <span className="sowing-hole-panel__seed-name">
                  {t('seeds.sowing.seed_row', { number: String(seed.number) })}
                </span>
                <div className="sowing-hole-panel__item-actions">
                  {seed.isSaved && (
                    <LockableActionButton
                      variant="neutral"
                      size="sm"
                      title={t('seeds.sowing.thin_description')}
                      aria-describedby={thinDescriptionId}
                      disabled={disabled}
                      onClick={() => onThinSeed?.(seed.id)}
                    >
                      {t('seeds.sowing.thin')}
                    </LockableActionButton>
                  )}
                  <LockableActionButton
                    variant="danger"
                    size="sm"
                    title={t('seeds.sowing.remove_mistake_description')}
                    aria-describedby={removeDescriptionId}
                    disabled={disabled}
                    onClick={() => onRemoveSeed?.(seed.id)}
                  >
                    {t('seeds.sowing.remove_mistake')}
                  </LockableActionButton>
                </div>
              </li>
            ))}
          </ul>
        </SeedList>
      )}
      {markedSeedIds.size > 0 && (
        <p className="sowing-hole-panel__marked" aria-live="polite">
          {markedSeedIds.size === 1
            ? t('transplant.hole.marked_one')
            : t('transplant.hole.marked', {
                count: String(markedSeedIds.size)
              })}
        </p>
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

import type { JSX } from 'react';

import { t } from '../../../i18n/core/t';
import type { UnplacedBedSummary } from '../../../types/Location/LocationLayout';
import type { GreenhouseMeta, LayoutMode } from './utils/layoutTypes';

import './unplacedBedsTray.css';

export interface UnplacedBedsTrayProps {
  readonly beds: readonly UnplacedBedSummary[];
  readonly unplacedGreenhouses?: readonly GreenhouseMeta[];
  readonly mode: LayoutMode;
  readonly onPlace?: (id: string) => void;
  readonly onPlaceGreenhouse?: (id: string) => void;
  readonly selectedId?: string | null;
}

function sizeText(item: { width: number; height: number }): string {
  return t('bed.technical_header.dimensions_value', {
    width: String(item.width),
    height: String(item.height)
  });
}

const ITEM_CLASS = 'unplaced-beds-tray__item';

function bedItemProps(isSelected: boolean) {
  return isSelected
    ? {
        className: `${ITEM_CLASS} ${ITEM_CLASS}--selected`,
        'aria-current': 'true' as const
      }
    : { className: ITEM_CLASS };
}

function GreenhouseItem({
  greenhouse,
  onPlace
}: Readonly<{ greenhouse: GreenhouseMeta; onPlace?: () => void }>) {
  const content = (
    <>
      <span className="unplaced-beds-tray__badge">
        {t('bed.layout.greenhouse.tray_badge')}
      </span>
      <span className="unplaced-beds-tray__name">{greenhouse.name}</span>
      <span className="unplaced-beds-tray__dimensions">
        {sizeText(greenhouse)}
      </span>
    </>
  );
  return (
    <li className={ITEM_CLASS}>
      {onPlace ? (
        <button
          type="button"
          className="unplaced-beds-tray__place"
          onClick={onPlace}
          aria-label={t('bed.layout.greenhouse.actions.tray_place', {
            name: greenhouse.name
          })}
        >
          {content}
        </button>
      ) : (
        <div className="unplaced-beds-tray__static">{content}</div>
      )}
    </li>
  );
}

export default function UnplacedBedsTray({
  beds,
  unplacedGreenhouses = [],
  mode,
  onPlace,
  onPlaceGreenhouse,
  selectedId = null
}: UnplacedBedsTrayProps): JSX.Element {
  const interactive = mode === 'position';

  return (
    <section
      className="unplaced-beds-tray"
      aria-label={t('bed.layout.tray_title')}
    >
      <h2 className="unplaced-beds-tray__title">
        {t('bed.layout.tray_title')}
      </h2>
      {beds.length === 0 && unplacedGreenhouses.length === 0 ? (
        <p className="unplaced-beds-tray__empty">
          {t('bed.layout.tray_empty')}
        </p>
      ) : (
        <ul className="unplaced-beds-tray__list">
          {beds.map((bed) => (
            <li key={bed.id} {...bedItemProps(bed.id === selectedId)}>
              {interactive ? (
                <button
                  type="button"
                  className="unplaced-beds-tray__place"
                  onClick={() => onPlace?.(bed.id)}
                  aria-label={t('bed.layout.tray_place_action', {
                    name: bed.name
                  })}
                >
                  <span className="unplaced-beds-tray__name">{bed.name}</span>
                  <span className="unplaced-beds-tray__dimensions">
                    {sizeText(bed)}
                  </span>
                </button>
              ) : (
                <div className="unplaced-beds-tray__static">
                  <span className="unplaced-beds-tray__name">{bed.name}</span>
                </div>
              )}
            </li>
          ))}
          {unplacedGreenhouses.map((greenhouse) => (
            <GreenhouseItem
              key={greenhouse.id}
              greenhouse={greenhouse}
              onPlace={
                interactive && onPlaceGreenhouse
                  ? () => onPlaceGreenhouse(greenhouse.id)
                  : undefined
              }
            />
          ))}
        </ul>
      )}
    </section>
  );
}

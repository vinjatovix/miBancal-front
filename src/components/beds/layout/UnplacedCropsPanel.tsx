import { useId, type JSX } from 'react';

import { t } from '../../../i18n/core/t';
import '../../../i18n/messages/transplant';
import Icon from '../../../shared/components/Icon/Icon';
import LockableButton from '../../../shared/components/LockableButton/LockableButton';

import './unplacedCropsPanel.css';

export interface UnplacedCropsPanelCrop {
  readonly id: string;
  readonly plantName: string;
}

export interface UnplacedCropsPanelGroup {
  readonly bedId: string;
  readonly bedName: string;
  readonly crops: readonly UnplacedCropsPanelCrop[];
}

export interface UnplacedCropsPanelProps {
  readonly groups: readonly UnplacedCropsPanelGroup[];
  readonly selectedIds: ReadonlySet<string>;
  readonly onToggle: (bedId: string, cropIds: readonly string[]) => void;
  readonly selectDisabled?: boolean;
  readonly showsHint?: boolean;
  readonly isTitleHidden?: boolean;
}

function placeHint(bed: string, count: number): string {
  return count === 1
    ? t('transplant.unplaced.hint_one', { bed })
    : t('transplant.unplaced.hint', { bed, count });
}

function selectLabel(
  crop: UnplacedCropsPanelCrop,
  crops: readonly UnplacedCropsPanelCrop[]
): string {
  const { plantName: plant } = crop;
  const namesakes = crops.filter(({ plantName }) => plantName === plant);
  return namesakes.length === 1
    ? t('transplant.unplaced.select', { plant })
    : t('transplant.unplaced.select_nth', {
        plant,
        position: namesakes.indexOf(crop) + 1,
        total: namesakes.length
      });
}

interface ToggleButtonProps {
  readonly text: string;
  readonly label: string;
  readonly isPressed: boolean;
  readonly disabled: boolean;
  readonly onClick: () => void;
}

function ToggleButton({
  text,
  label,
  isPressed,
  disabled,
  onClick
}: ToggleButtonProps): JSX.Element {
  return (
    <LockableButton
      className="unplaced-crops-panel__button"
      aria-label={label}
      aria-pressed={isPressed}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon name="check" className="unplaced-crops-panel__check" decorative />
      <span className="unplaced-crops-panel__name">{text}</span>
    </LockableButton>
  );
}

interface BedGroupProps extends Omit<
  UnplacedCropsPanelProps,
  'groups' | 'isTitleHidden'
> {
  readonly group: UnplacedCropsPanelGroup;
}

function BedGroup({
  group: { bedId, bedName, crops },
  selectedIds,
  onToggle,
  selectDisabled = false,
  showsHint = false
}: BedGroupProps): JSX.Element {
  const nameId = useId();
  const markedCount = crops.filter(({ id }) => selectedIds.has(id)).length;

  return (
    <fieldset className="unplaced-crops-panel__group" aria-labelledby={nameId}>
      <div className="unplaced-crops-panel__header">
        <span id={nameId} className="unplaced-crops-panel__bed">
          {bedName}
        </span>
        {crops.length > 1 && (
          <ToggleButton
            text={t('transplant.unplaced.all')}
            label={t('transplant.unplaced.all_of_bed', { bed: bedName })}
            isPressed={markedCount === crops.length}
            disabled={selectDisabled}
            onClick={() =>
              onToggle(
                bedId,
                crops.map(({ id }) => id)
              )
            }
          />
        )}
      </div>
      <p className="unplaced-crops-panel__hint" aria-live="polite">
        {showsHint && markedCount > 0
          ? placeHint(bedName, markedCount)
          : t('transplant.unplaced.choose')}
      </p>
      <ul className="unplaced-crops-panel__list">
        {crops.map((crop) => (
          <li key={crop.id} className="unplaced-crops-panel__crop">
            <ToggleButton
              text={crop.plantName}
              label={selectLabel(crop, crops)}
              isPressed={selectedIds.has(crop.id)}
              disabled={selectDisabled}
              onClick={() => onToggle(bedId, [crop.id])}
            />
          </li>
        ))}
      </ul>
    </fieldset>
  );
}

export default function UnplacedCropsPanel({
  groups,
  isTitleHidden = false,
  ...marking
}: UnplacedCropsPanelProps): JSX.Element | null {
  const titleId = useId();
  const visibleGroups = groups.filter((group) => group.crops.length > 0);
  if (visibleGroups.length === 0) return null;

  return (
    <section className="unplaced-crops-panel" aria-labelledby={titleId}>
      <h2
        id={titleId}
        className={isTitleHidden ? 'sr-only' : 'unplaced-crops-panel__title'}
      >
        {t('transplant.unplaced.title')}
      </h2>
      <div className="unplaced-crops-panel__groups">
        {visibleGroups.map((group) => (
          <BedGroup key={group.bedId} group={group} {...marking} />
        ))}
      </div>
    </section>
  );
}

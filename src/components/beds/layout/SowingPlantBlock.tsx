import { useId, type JSX, type ReactNode, type Ref } from 'react';

import { t } from '../../../i18n/core/t';
import LockableActionButton from '../../../shared/components/LockableButton/LockableActionButton';
import './sowingPlantBlock.css';

interface SowingPlantBlockProps {
  readonly plantName: string;
  readonly headingRef?: Ref<HTMLHeadingElement>;
  readonly onChangePlant: () => void;
  readonly dayField: ReactNode;
  readonly children?: ReactNode;
}

export default function SowingPlantBlock({
  plantName,
  headingRef,
  onChangePlant,
  dayField,
  children
}: SowingPlantBlockProps): JSX.Element {
  const headingId = useId();
  return (
    <fieldset className="sowing-plant-block" aria-labelledby={headingId}>
      <div className="sowing-plant-block__header">
        <h2
          id={headingId}
          ref={headingRef}
          tabIndex={-1}
          className="sowing-plant-block__heading"
        >
          {t('bed.placement.placing_active_short', { name: plantName })}
        </h2>
        <LockableActionButton
          variant="secondary"
          size="sm"
          className="sowing-plant-block__change"
          onClick={onChangePlant}
        >
          {t('bed.placement.change_plant')}
        </LockableActionButton>
      </div>
      {dayField}
      {children}
    </fieldset>
  );
}

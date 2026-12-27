import { useId, type JSX, type ReactNode } from 'react';

import { t } from '../../../i18n/core/t';
import './sowingPlantBlock.css';

interface SowingPlantBlockProps {
  readonly plantName: string;
  readonly dayField: ReactNode;
  readonly children?: ReactNode;
}

export default function SowingPlantBlock({
  plantName,
  dayField,
  children
}: SowingPlantBlockProps): JSX.Element {
  const headingId = useId();
  return (
    <fieldset className="sowing-plant-block" aria-labelledby={headingId}>
      <h3 id={headingId} className="sowing-plant-block__heading">
        {t('bed.placement.placing_active_short', { name: plantName })}
      </h3>
      {dayField}
      {children}
    </fieldset>
  );
}

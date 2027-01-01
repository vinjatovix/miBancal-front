import type { JSX } from 'react';

import CropOriginFields from '../../../../components/beds/layout/CropOriginFields/CropOriginFields';
import { planFieldLock } from '../hooks/interaction/planFieldLock';
import type { useLayoutPlantPlacement } from '../hooks/useLayoutPlantPlacement';
import SowingDayField from './SowingDayField';

interface NewCropFieldsProps {
  readonly placement: Pick<
    ReturnType<typeof useLayoutPlantPlacement>,
    'sowingDay' | 'origin' | 'interaction'
  >;
}

export default function NewCropFields({
  placement: { sowingDay, origin, interaction }
}: NewCropFieldsProps): JSX.Element {
  const lock = planFieldLock(interaction?.state);
  return (
    <>
      <SowingDayField day={sowingDay} lock={lock} />
      <CropOriginFields
        origin={origin.control}
        today={sowingDay.today}
        lock={lock}
      />
    </>
  );
}

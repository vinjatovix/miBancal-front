import type { JSX } from 'react';

import CropOriginFields from '../../../../components/beds/layout/CropOriginFields/CropOriginFields';
import type { useLayoutPlantPlacement } from '../hooks/useLayoutPlantPlacement';
import SowingDayField from './SowingDayField';

interface NewCropFieldsProps {
  readonly placement: Pick<
    ReturnType<typeof useLayoutPlantPlacement>,
    'sowingDay' | 'origin'
  >;
}

export default function NewCropFields({
  placement: { sowingDay, origin }
}: NewCropFieldsProps): JSX.Element {
  return (
    <>
      <SowingDayField day={sowingDay} />
      <CropOriginFields origin={origin.control} today={sowingDay.today} />
    </>
  );
}

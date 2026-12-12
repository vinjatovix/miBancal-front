import type { CreateBedRequest } from '../../../types/Bed/Bed';
import { toBedShapeInput } from '../../../types/Bed/BedShape';
import { formShapeKind, formSize } from './bedFormShape';
import type { BedFormData } from './validateBedForm';

export function buildCreateBedRequest(
  values: BedFormData,
  id: string
): CreateBedRequest {
  return {
    id,
    name: values.name.trim(),
    ...formSize(values),
    depth: Number(values.depth),
    locationId: values.locationId.trim(),
    shape: toBedShapeInput(formShapeKind(values)),
    ...(values.bedType === '' ? {} : { bedType: values.bedType }),
    ...(values.environment === '' ? {} : { environment: values.environment })
  };
}

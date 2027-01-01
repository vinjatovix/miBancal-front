import type {
  CropFieldError,
  CropTextControl
} from '../../../../../components/beds/layout/CropDetailsCard/cropDetailsTypes';
import type { SharedText } from '../../../../../components/beds/layout/CropDetailsCard/cropDetailsValues';

interface CropTextControlParams {
  readonly saved: SharedText;
  readonly touched: string | undefined;
  readonly error: CropFieldError | undefined;
  readonly onTouch: (value: string | undefined) => void;
}

export function cropTextControl({
  saved,
  touched,
  error,
  onTouch
}: CropTextControlParams): CropTextControl {
  if (!saved.isMixed) {
    return {
      value: touched ?? saved.value,
      isMixed: false,
      error,
      onChange: (value) => onTouch(value === saved.value ? undefined : value)
    };
  }
  const isPending = touched?.trim() === '';
  return {
    value: isPending ? '' : (touched ?? saved.value),
    isMixed: touched === undefined,
    error,
    onChange: (value) => {
      if (value.trim()) onTouch(value);
      else if (!isPending) onTouch(undefined);
    },
    eraseAll: {
      isPending,
      onToggle: () => onTouch(isPending ? undefined : '')
    }
  };
}

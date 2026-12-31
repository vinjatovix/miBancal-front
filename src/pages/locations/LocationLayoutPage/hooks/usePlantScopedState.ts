import {
  useCallback,
  useState,
  type Dispatch,
  type SetStateAction
} from 'react';

export function usePlantScopedState<T>(
  initial: T,
  plantId: string | undefined
): readonly [T, Dispatch<SetStateAction<T>>, () => void] {
  const [value, setValue] = useState<T>(initial);
  const [lastPlantId, setLastPlantId] = useState(plantId);
  const reset = useCallback(() => setValue(initial), [initial]);

  if (plantId !== undefined && plantId !== lastPlantId) {
    setLastPlantId(plantId);
    setValue(initial);
  }

  return [value, setValue, reset];
}

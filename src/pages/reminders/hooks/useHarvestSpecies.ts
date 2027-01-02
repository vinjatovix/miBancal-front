import {
  speciesOfReminder,
  withRecordedSpecies,
  type SpeciesChoice
} from '../utils/completionForm';
import type { ReminderView } from '../utils/reminderView';
import {
  GARDEN_LOOKUP_STATUSES,
  type GardenLookup
} from './useReminderGardenLookup';
import { useSpeciesNames } from './useSpeciesNames';

export type CompletionGarden = Pick<
  GardenLookup,
  | 'cropsById'
  | 'status'
  | 'error'
  | 'retry'
  | 'isSharedLoading'
  | 'sharedError'
  | 'retryShared'
>;

export interface HarvestSpeciesNeeds {
  readonly view: ReminderView;
  readonly garden: CompletionGarden;
  readonly date: string;
  readonly today: string;
  readonly recordedIds: readonly string[];
}

export interface HarvestSpecies {
  readonly species: readonly SpeciesChoice[];
  readonly isLoading: boolean;
  readonly error: unknown;
  readonly isOnlyMissingThatDay: boolean;
  readonly retry: () => void;
}

export function useHarvestSpecies({
  view,
  garden,
  date,
  today,
  recordedIds
}: HarvestSpeciesNeeds): HarvestSpecies {
  const { cropsById, status, retry, retryShared } = garden;
  const nameOfSpecies = useSpeciesNames(recordedIds);
  const species = withRecordedSpecies(
    speciesOfReminder(view, cropsById, date),
    recordedIds,
    nameOfSpecies
  );
  const isEmpty = species.length === 0;
  return {
    species,
    isLoading:
      status === GARDEN_LOOKUP_STATUSES.loading ||
      (isEmpty && garden.isSharedLoading),
    error: garden.error ?? (isEmpty ? garden.sharedError : null),
    isOnlyMissingThatDay:
      isEmpty && speciesOfReminder(view, cropsById, today).length > 0,
    retry: () => {
      retry();
      retryShared();
    }
  };
}

type ConflictDetail<Keys extends string> = Readonly<
  Partial<Record<Keys, string>>
> &
  Readonly<Record<string, string>>;

export type LayoutConflictType =
  | 'bedOverlap'
  | 'greenhouseOverlap'
  | 'structureBoundary'
  | 'concurrentModification';

export type GreenhouseConflictType =
  | 'greenhouseOverlap'
  | 'structureBoundary'
  | 'concurrentModification';

export type LayoutConflictErrorDetail = ConflictDetail<
  'bedId' | 'otherBedId' | 'greenhouseId' | 'otherGreenhouseId' | 'locationId'
> & {
  readonly conflictType?: LayoutConflictType;
};

export type GreenhouseCreateConflictErrorDetail = ConflictDetail<
  'greenhouseId' | 'bedId' | 'locationId'
> & {
  readonly conflictType?: GreenhouseConflictType;
};

export type GreenhouseConflictErrorDetail = ConflictDetail<
  'greenhouseId' | 'bedId' | 'locationId'
> & {
  readonly conflictType?: GreenhouseConflictType;
};

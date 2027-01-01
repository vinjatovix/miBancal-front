import { useEffect, useId, useRef, type JSX } from 'react';

import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import '../../../i18n/messages/transplant';
import type { TransplantConflict } from '../../../pages/locations/LocationLayoutPage/hooks/transplantDistribution';
import { plantingRulesFor } from '../../../shared/utils/bedPlantingRules';
import type { BedType } from '../../../types/Bed/Bed';
import {
  BRUSH_PATTERNS,
  type BrushPatternType
} from '../../../types/PlantInstance/brushSelectionTypes';

import './transplantPlacementBar.css';

export interface TransplantPlacementBarCrop {
  readonly id: string;
  readonly name: string;
}

export interface TransplantPlacementBarPending extends TransplantPlacementBarCrop {
  readonly plantId: string;
}

export interface TransplantPlacementBarConflict extends TransplantPlacementBarCrop {
  readonly kind: TransplantConflict;
}

export interface TransplantPlacementBarProps {
  readonly bedName: string;
  readonly bedType: BedType | null;
  readonly pattern: BrushPatternType;
  readonly placedCount: number;
  readonly pending: readonly TransplantPlacementBarPending[];
  readonly conflicts: readonly TransplantPlacementBarConflict[];
  readonly isSubmitting?: boolean;
  readonly failureMessage?: string | null;
  readonly onChangeDestination: () => void;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}

const CONFLICT_KEYS: Readonly<Record<TransplantConflict, I18nKey>> = {
  collision: 'transplant.placing.collision',
  outOfBounds: 'transplant.placing.out_of_bounds'
};

const HINT_KEYS: Readonly<Record<BrushPatternType, I18nKey>> = {
  [BRUSH_PATTERNS.individual]: 'transplant.placing.hint_individual',
  [BRUSH_PATTERNS.singleRow]: 'transplant.placing.hint_single_row',
  [BRUSH_PATTERNS.doubleRow]: 'transplant.placing.hint_double_row',
  [BRUSH_PATTERNS.staggeredTriangle]: 'transplant.placing.hint_staggered'
};

function hintKey({
  bedType,
  pattern,
  pending
}: Pick<
  TransplantPlacementBarProps,
  'bedType' | 'pattern' | 'pending'
>): I18nKey {
  if (plantingRulesFor(bedType).allowsBrushPatterns) return HINT_KEYS[pattern];
  return pending.length === 1
    ? 'transplant.placing.hint_seedbed_one'
    : 'transplant.placing.hint_seedbed';
}

function confirmBlockedReason(
  placed: number,
  conflicts: number
): string | undefined {
  if (placed === 0) return t('transplant.placing.confirm_empty');
  if (conflicts > 0) return t('transplant.placing.confirm_conflicts');
  return undefined;
}

function remainingText(pending: number): string {
  if (pending === 0) return t('transplant.placing.all_placed');
  return pending === 1
    ? t('transplant.placing.remaining_one')
    : t('transplant.placing.remaining', { count: pending });
}

function conflictText(conflict: TransplantPlacementBarConflict): string {
  return t(CONFLICT_KEYS[conflict.kind], { plant: conflict.name });
}

interface PlantGroup {
  readonly plantId: string;
  readonly name: string;
  readonly count: number;
}

function groupByPlant(
  pending: readonly TransplantPlacementBarPending[]
): readonly PlantGroup[] {
  const groups = new Map<string, PlantGroup>();
  for (const { plantId, name } of pending) {
    const count = (groups.get(plantId)?.count ?? 0) + 1;
    groups.set(plantId, { plantId, name, count });
  }
  return [...groups.values()];
}

function groupText({ name, count }: PlantGroup): string {
  return count === 1
    ? name
    : t('transplant.placing.pending_group', { plant: name, count });
}

interface CropListsProps {
  readonly groups: readonly PlantGroup[];
  readonly conflicts: readonly TransplantPlacementBarConflict[];
}

function CropLists({ groups, conflicts }: CropListsProps): JSX.Element {
  return (
    <>
      {groups.length > 0 && (
        <ul
          className="transplant-placement-bar__list"
          aria-label={t('transplant.placing.pending_list')}
        >
          {groups.map((group) => (
            <li key={group.plantId}>{groupText(group)}</li>
          ))}
        </ul>
      )}
      {conflicts.length > 0 && (
        <ul
          className="transplant-placement-bar__list transplant-placement-bar__list--conflicts"
          aria-label={t('transplant.placing.conflicts_list')}
        >
          {conflicts.map((conflict) => (
            <li key={conflict.id}>{conflictText(conflict)}</li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function TransplantPlacementBar({
  bedName,
  bedType,
  pattern,
  placedCount,
  pending,
  conflicts,
  isSubmitting = false,
  failureMessage = null,
  onChangeDestination,
  onCancel,
  onConfirm
}: TransplantPlacementBarProps): JSX.Element {
  const barRef = useRef<HTMLDivElement>(null);
  const reasonId = useId();
  const groups = groupByPlant(pending);
  const blockedReason = confirmBlockedReason(placedCount, conflicts.length);

  useEffect(() => {
    barRef.current?.focus();
  }, []);

  return (
    <div
      ref={barRef}
      role="toolbar"
      tabIndex={-1}
      aria-label={t('transplant.placing.toolbar', { bed: bedName })}
      className="transplant-placement-bar"
    >
      <p className="transplant-placement-bar__status" aria-live="polite">
        {remainingText(pending.length)}
      </p>
      <p className="transplant-placement-bar__hint">
        {t(hintKey({ bedType, pattern, pending }), { bed: bedName })}
      </p>
      {groups.length > 1 && (
        <p className="transplant-placement-bar__status">
          {t('transplant.placing.next', { plant: groups[0].name })}
        </p>
      )}
      <CropLists groups={groups} conflicts={conflicts} />
      {failureMessage && (
        <p role="alert" className="transplant-placement-bar__failure">
          {failureMessage}
        </p>
      )}
      <div className="transplant-placement-bar__actions">
        <button
          type="button"
          className="transplant-placement-bar__button"
          disabled={isSubmitting}
          onClick={onChangeDestination}
        >
          {t('transplant.placing.change_destination')}
        </button>
        <button
          type="button"
          className="transplant-placement-bar__button"
          disabled={isSubmitting}
          onClick={onCancel}
        >
          {t('transplant.placing.cancel')}
        </button>
        <button
          type="button"
          className="transplant-placement-bar__button transplant-placement-bar__button--primary"
          disabled={isSubmitting}
          aria-disabled={blockedReason ? true : undefined}
          aria-describedby={blockedReason ? reasonId : undefined}
          title={blockedReason}
          onClick={blockedReason ? undefined : onConfirm}
        >
          {t('transplant.placing.confirm')}
        </button>
        {blockedReason && (
          <span id={reasonId} className="sr-only">
            {blockedReason}
          </span>
        )}
      </div>
    </div>
  );
}

import { useId, useMemo, useState } from 'react';

import { t } from '../../../../../i18n/core/t';
import Button from '../../../../../shared/components/Button/Button';
import type { RemedyPurpose } from '../../../../../types/Anomaly/Anomaly';
import type { ActiveGardenInputOption } from '../../../hooks/useActiveGardenInputs';
import {
  ANOMALY_MAX_REMEDIES,
  type AnomalyRemedyFormItem,
  type SupportResourceFormItem
} from '../types';
import { AnomalyRemedyItem } from './AnomalyRemedyItem';

import './anomalyRemediesSection.css';

export interface AnomalyRemediesSectionProps {
  readonly remedies: readonly AnomalyRemedyFormItem[];
  readonly activeInputs: readonly ActiveGardenInputOption[];
  readonly activeInputSlugs?: ReadonlySet<string>;
  readonly error?: string;
  readonly onAddRemedy: (slug: string) => void;
  readonly onRemoveRemedy: (id: string) => void;
  readonly onReorderRemedies: (
    sourceIndex: number,
    destinationIndex: number
  ) => void;
  readonly onTogglePurpose: (id: string, purpose: RemedyPurpose) => void;
  readonly onAddResource: (remedyId: string) => void;
  readonly onUpdateResource: (
    remedyId: string,
    resourceId: string,
    patch: Partial<Omit<SupportResourceFormItem, 'id'>>
  ) => void;
  readonly onRemoveResource: (remedyId: string, resourceId: string) => void;
}

export function AnomalyRemediesSection({
  remedies,
  activeInputs,
  activeInputSlugs,
  error,
  onAddRemedy,
  onRemoveRemedy,
  onReorderRemedies,
  onTogglePurpose,
  onAddResource,
  onUpdateResource,
  onRemoveResource
}: AnomalyRemediesSectionProps) {
  const selectId = useId();
  const [selectedSlug, setSelectedSlug] = useState<string>('');

  const activeMap = useMemo(
    () => new Map(activeInputs.map((input) => [input.slug, input])),
    [activeInputs]
  );

  const linkedSlugs = useMemo(
    () => new Set(remedies.map((r) => r.input)),
    [remedies]
  );

  const availableInputs = useMemo(
    () => activeInputs.filter((input) => !linkedSlugs.has(input.slug)),
    [activeInputs, linkedSlugs]
  );

  const isLimitReached = remedies.length >= ANOMALY_MAX_REMEDIES;

  const handleAdd = () => {
    if (!selectedSlug || isLimitReached) return;
    onAddRemedy(selectedSlug);
    setSelectedSlug('');
  };

  return (
    <fieldset className="anomaly-form__section">
      <legend className="anomaly-form__section-title">
        {t('anomaly.form.remedies.title')}
      </legend>

      {error && (
        <p className="anomaly-form__error" role="alert">
          {error}
        </p>
      )}

      <div className="anomaly-remedies-section">
        <div className="anomaly-remedies-section__add-control">
          <div className="anomaly-remedies-section__select anomaly-form__field">
            <label htmlFor={selectId} className="anomaly-form__label">
              {t('anomaly.form.remedies.select_label')}
            </label>
            <select
              id={selectId}
              className="anomaly-form__input"
              value={selectedSlug}
              disabled={isLimitReached}
              onChange={(e) => setSelectedSlug(e.target.value)}
            >
              <option value="">
                {t('anomaly.form.remedies.select_placeholder')}
              </option>
              {availableInputs.map((input) => (
                <option key={input.id} value={input.slug}>
                  {input.name}
                </option>
              ))}
            </select>
          </div>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleAdd}
            disabled={!selectedSlug || isLimitReached}
          >
            {t('anomaly.form.remedies.add_button')}
          </Button>
        </div>

        {isLimitReached && (
          <p className="anomaly-form__hint">
            {t('anomaly.form.remedies.max_reached')}
          </p>
        )}

        {!isLimitReached &&
          availableInputs.length === 0 &&
          activeInputs.length > 0 && (
            <p className="anomaly-form__hint">
              {t('anomaly.form.remedies.all_added')}
            </p>
          )}

        {remedies.length === 0 ? (
          <p className="anomaly-remedies-section__empty">
            {t('anomaly.form.remedies.empty')}
          </p>
        ) : (
          <ol className="anomaly-remedies-section__list">
            {remedies.map((remedy, index) => {
              const displayName =
                activeMap.get(remedy.input)?.name ?? remedy.input;
              const isInactive = activeInputSlugs
                ? !activeInputSlugs.has(remedy.input)
                : false;

              return (
                <AnomalyRemedyItem
                  key={remedy.id}
                  remedy={remedy}
                  priority={index + 1}
                  displayName={displayName}
                  isInactive={isInactive}
                  isFirst={index === 0}
                  isLast={index === remedies.length - 1}
                  onMoveUp={() => onReorderRemedies(index, index - 1)}
                  onMoveDown={() => onReorderRemedies(index, index + 1)}
                  onRemove={() => onRemoveRemedy(remedy.id)}
                  onTogglePurpose={(purpose) =>
                    onTogglePurpose(remedy.id, purpose)
                  }
                  onAddResource={() => onAddResource(remedy.id)}
                  onUpdateResource={(resourceId, patch) =>
                    onUpdateResource(remedy.id, resourceId, patch)
                  }
                  onRemoveResource={(resourceId) =>
                    onRemoveResource(remedy.id, resourceId)
                  }
                />
              );
            })}
          </ol>
        )}
      </div>
    </fieldset>
  );
}

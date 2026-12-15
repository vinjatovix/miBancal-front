import { t } from '../../../../../i18n/core/t';
import Button from '../../../../../shared/components/Button/Button';
import type { RemedyPurpose } from '../../../../../types/Anomaly/Anomaly';
import type { AnomalyRemedyFormItem, SupportResourceFormItem } from '../types';

export interface AnomalyRemedyItemProps {
  readonly remedy: AnomalyRemedyFormItem;
  readonly priority: number;
  readonly displayName: string;
  readonly isInactive?: boolean;
  readonly isFirst: boolean;
  readonly isLast: boolean;
  readonly onMoveUp: () => void;
  readonly onMoveDown: () => void;
  readonly onRemove: () => void;
  readonly onTogglePurpose: (purpose: RemedyPurpose) => void;
  readonly onAddResource: () => void;
  readonly onUpdateResource: (
    resourceId: string,
    patch: Partial<Omit<SupportResourceFormItem, 'id'>>
  ) => void;
  readonly onRemoveResource: (resourceId: string) => void;
}

function isSupportResourceType(
  value: string
): value is SupportResourceFormItem['type'] {
  return value === 'article' || value === 'video' || value === 'image';
}

export function AnomalyRemedyItem({
  remedy,
  priority,
  displayName,
  isInactive = false,
  isFirst,
  isLast,
  onMoveUp,
  onMoveDown,
  onRemove,
  onTogglePurpose,
  onAddResource,
  onUpdateResource,
  onRemoveResource
}: AnomalyRemedyItemProps) {
  const isPreventive = remedy.purposes.includes('preventive');
  const isCurative = remedy.purposes.includes('curative');

  return (
    <li className="anomaly-remedy-card">
      <div className="anomaly-remedy-card__header">
        <div className="anomaly-remedy-card__identity">
          <span className="anomaly-remedy-card__priority">#{priority}</span>
          <span className="anomaly-remedy-card__name">{displayName}</span>
          {isInactive && (
            <span className="anomaly-remedy-card__retired-badge">
              {t('anomaly.form.remedies.inactive_badge')}
            </span>
          )}
        </div>
        <div className="anomaly-remedy-card__actions">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            icon="chevron_up"
            onClick={onMoveUp}
            disabled={isFirst}
            aria-label={t('anomaly.form.remedies.move_up', {
              name: displayName
            })}
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            icon="chevron_down"
            onClick={onMoveDown}
            disabled={isLast}
            aria-label={t('anomaly.form.remedies.move_down', {
              name: displayName
            })}
          />
          <Button
            type="button"
            variant="danger"
            size="sm"
            onClick={onRemove}
            aria-label={t('anomaly.form.remedies.remove', {
              name: displayName
            })}
          >
            {t('common.delete')}
          </Button>
        </div>
      </div>

      <fieldset className="anomaly-remedy-card__purposes">
        <legend className="anomaly-remedy-card__purposes-legend">
          {t('anomaly.form.remedies.purposes_legend')}
        </legend>
        <div className="anomaly-remedy-card__purposes-options">
          <label className="anomaly-remedy-card__purpose-checkbox">
            <input
              type="checkbox"
              checked={isPreventive}
              onChange={() => onTogglePurpose('preventive')}
            />
            {t('anomaly.form.remedies.purpose_preventive')}
          </label>
          <label className="anomaly-remedy-card__purpose-checkbox">
            <input
              type="checkbox"
              checked={isCurative}
              onChange={() => onTogglePurpose('curative')}
            />
            {t('anomaly.form.remedies.purpose_curative')}
          </label>
        </div>
      </fieldset>

      <details className="anomaly-remedy-card__sources">
        <summary className="anomaly-remedy-card__sources-summary">
          {t('anomaly.form.remedies.sources_summary', {
            count: remedy.resources.length
          })}
        </summary>
        <div className="anomaly-remedy-card__sources-content">
          {remedy.resources.map((res) => (
            <div key={res.id} className="anomaly-remedy-card__source-item">
              <div className="anomaly-form__field">
                <label htmlFor={`res-url-${res.id}`}>
                  {t('anomaly.form.remedies.source_url')}
                </label>
                <input
                  id={`res-url-${res.id}`}
                  type="url"
                  className="anomaly-form__input"
                  value={res.url}
                  placeholder={t(
                    'anomaly.form.remedies.source_url_placeholder'
                  )}
                  onChange={(e) =>
                    onUpdateResource(res.id, { url: e.target.value })
                  }
                />
              </div>

              <div className="anomaly-form__field">
                <label htmlFor={`res-type-${res.id}`}>
                  {t('anomaly.form.remedies.source_type')}
                </label>
                <select
                  id={`res-type-${res.id}`}
                  className="anomaly-form__input"
                  value={res.type}
                  onChange={(e) => {
                    const nextType = e.target.value;
                    if (isSupportResourceType(nextType)) {
                      onUpdateResource(res.id, { type: nextType });
                    }
                  }}
                >
                  <option value="article">
                    {t('anomaly.form.remedies.source_types.article')}
                  </option>
                  <option value="video">
                    {t('anomaly.form.remedies.source_types.video')}
                  </option>
                  <option value="image">
                    {t('anomaly.form.remedies.source_types.image')}
                  </option>
                </select>
              </div>

              <div className="anomaly-form__field">
                <label htmlFor={`res-title-${res.id}`}>
                  {t('anomaly.form.remedies.source_title')}
                </label>
                <input
                  id={`res-title-${res.id}`}
                  type="text"
                  className="anomaly-form__input"
                  value={res.title}
                  placeholder={t(
                    'anomaly.form.remedies.source_title_placeholder'
                  )}
                  onChange={(e) =>
                    onUpdateResource(res.id, { title: e.target.value })
                  }
                />
              </div>

              <div className="anomaly-form__field">
                <label htmlFor={`res-source-${res.id}`}>
                  {t('anomaly.form.remedies.source_org')}
                </label>
                <input
                  id={`res-source-${res.id}`}
                  type="text"
                  className="anomaly-form__input"
                  value={res.source}
                  placeholder={t(
                    'anomaly.form.remedies.source_org_placeholder'
                  )}
                  onChange={(e) =>
                    onUpdateResource(res.id, { source: e.target.value })
                  }
                />
              </div>

              <div className="anomaly-remedy-card__source-actions">
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  onClick={() => onRemoveResource(res.id)}
                >
                  {t('anomaly.form.remedies.remove_source')}
                </Button>
              </div>
            </div>
          ))}

          <div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onAddResource}
            >
              {t('anomaly.form.remedies.add_source')}
            </Button>
          </div>
        </div>
      </details>
    </li>
  );
}

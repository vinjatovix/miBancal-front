import { monthNames } from '../../../../../i18n/core/monthNames';
import { t } from '../../../../../i18n/core/t';
import { FieldError, TextArea, TextInput } from '../AnomalyFormControls';
import type { AnomalyFormState } from '../types';
import './anomalyRiskSeasonFields.css';

interface AnomalyRiskSeasonFieldsProps {
  readonly values: AnomalyFormState;
  readonly errors: Record<string, string>;
  readonly setField: <K extends keyof AnomalyFormState>(
    field: K,
    value: AnomalyFormState[K]
  ) => void;
}

export function AnomalyRiskSeasonFields({
  values,
  errors,
  setField
}: AnomalyRiskSeasonFieldsProps) {
  const toggleMonth = (month: number) => {
    const current = values.riskSeasonMonths;
    const next = current.includes(month)
      ? current.filter((m) => m !== month)
      : [...current, month].sort((a, b) => a - b);
    setField('riskSeasonMonths', next);
  };

  const isDisease = values.category === 'disease';

  return (
    <div className="anomaly-risk-season-fields">
      <div className="anomaly-risk-season-fields__section">
        <label className="anomaly-risk-season-fields__checkbox">
          <input
            type="checkbox"
            checked={values.hasRiskSeason}
            onChange={(e) => {
              const checked = e.target.checked;
              setField('hasRiskSeason', checked);
              if (!checked && values.hasInfectionCriteria) {
                setField('hasInfectionCriteria', false);
              }
            }}
          />
          {t('anomaly.form.fields.has_risk_season')}
        </label>
        <FieldError message={errors.riskSeason} />

        {values.hasRiskSeason && (
          <>
            <fieldset className="anomaly-risk-season-fields__months">
              <legend className="anomaly-form__label">
                {t('anomaly.form.fields.risk_season_months')}
              </legend>
              <div className="anomaly-risk-season-fields__month-chips">
                {monthNames().map(({ displayMonth, short, long }) => {
                  const selected =
                    values.riskSeasonMonths.includes(displayMonth);
                  return (
                    <button
                      key={displayMonth}
                      type="button"
                      aria-pressed={selected}
                      className={
                        selected
                          ? 'anomaly-risk-season-fields__month-btn anomaly-risk-season-fields__month-btn--active'
                          : 'anomaly-risk-season-fields__month-btn'
                      }
                      onClick={() => toggleMonth(displayMonth)}
                    >
                      <span aria-hidden="true">{short}</span>
                      <span className="sr-only">{long}</span>
                    </button>
                  );
                })}
              </div>
              <FieldError message={errors.riskSeasonMonths} />
            </fieldset>

            <div className="anomaly-risk-season-fields__grid">
              <TextInput
                id="risk-season-temp-min"
                label={t('anomaly.form.fields.risk_season_temp_min')}
                value={values.riskSeasonTempMin}
                error={errors.riskSeasonTempMin}
                placeholder={t(
                  'anomaly.form.fields.risk_season_temp_min_placeholder'
                )}
                onChange={(v) => setField('riskSeasonTempMin', v)}
              />
              <TextInput
                id="risk-season-temp-max"
                label={t('anomaly.form.fields.risk_season_temp_max')}
                value={values.riskSeasonTempMax}
                error={errors.riskSeasonTempMax}
                placeholder={t(
                  'anomaly.form.fields.risk_season_temp_max_placeholder'
                )}
                onChange={(v) => setField('riskSeasonTempMax', v)}
              />
            </div>
            <FieldError message={errors.riskSeasonMeanTemperature} />

            <label className="anomaly-risk-season-fields__checkbox">
              <input
                type="checkbox"
                checked={values.riskSeasonApproximate}
                onChange={(e) =>
                  setField('riskSeasonApproximate', e.target.checked)
                }
              />
              {t('anomaly.form.fields.risk_season_approximate')}
            </label>

            <TextArea
              id="risk-season-sources"
              label={t('anomaly.form.fields.risk_season_sources')}
              value={values.riskSeasonSources}
              error={errors.riskSeasonSources}
              placeholder={t(
                'anomaly.form.fields.risk_season_sources_placeholder'
              )}
              onChange={(v) => setField('riskSeasonSources', v)}
            />
          </>
        )}
      </div>

      {isDisease && values.hasRiskSeason && (
        <div className="anomaly-risk-season-fields__section">
          <label className="anomaly-risk-season-fields__checkbox">
            <input
              type="checkbox"
              checked={values.hasInfectionCriteria}
              onChange={(e) =>
                setField('hasInfectionCriteria', e.target.checked)
              }
            />
            {t('anomaly.form.fields.has_infection_criteria')}
          </label>
          <FieldError message={errors.infectionCriteria} />

          {values.hasInfectionCriteria && (
            <>
              <TextInput
                id="infection-consecutive-days"
                label={t('anomaly.form.fields.infection_consecutive_days')}
                value={values.infectionConsecutiveDays}
                error={errors.infectionConsecutiveDays}
                onChange={(v) => setField('infectionConsecutiveDays', v)}
              />

              <TextInput
                id="infection-min-temp"
                label={t('anomaly.form.fields.infection_min_temp')}
                value={values.infectionMinTemp}
                error={errors.infectionMinTemp}
                placeholder={t(
                  'anomaly.form.fields.infection_min_temp_placeholder'
                )}
                onChange={(v) => setField('infectionMinTemp', v)}
              />

              <div className="anomaly-risk-season-fields__grid">
                <TextInput
                  id="infection-mean-temp-min"
                  label={t('anomaly.form.fields.infection_mean_temp_min')}
                  value={values.infectionMeanTempMin}
                  error={errors.infectionMeanTempMin}
                  placeholder={t(
                    'anomaly.form.fields.infection_mean_temp_min_placeholder'
                  )}
                  onChange={(v) => setField('infectionMeanTempMin', v)}
                />
                <TextInput
                  id="infection-mean-temp-max"
                  label={t('anomaly.form.fields.infection_mean_temp_max')}
                  value={values.infectionMeanTempMax}
                  error={errors.infectionMeanTempMax}
                  placeholder={t(
                    'anomaly.form.fields.infection_mean_temp_max_placeholder'
                  )}
                  onChange={(v) => setField('infectionMeanTempMax', v)}
                />
              </div>
              <FieldError
                message={
                  errors.infectionThermal || errors.infectionMeanTemperature
                }
              />

              <div className="anomaly-risk-season-fields__grid">
                <TextInput
                  id="infection-humid-hours"
                  label={t('anomaly.form.fields.infection_humid_hours')}
                  value={values.infectionHumidHours}
                  error={errors.infectionHumidHours}
                  placeholder={t(
                    'anomaly.form.fields.infection_humid_hours_placeholder'
                  )}
                  onChange={(v) => setField('infectionHumidHours', v)}
                />
                <TextInput
                  id="infection-min-precipitation"
                  label={t('anomaly.form.fields.infection_min_precipitation')}
                  value={values.infectionMinPrecipitation}
                  error={errors.infectionMinPrecipitation}
                  placeholder={t(
                    'anomaly.form.fields.infection_min_precipitation_placeholder'
                  )}
                  onChange={(v) => setField('infectionMinPrecipitation', v)}
                />
              </div>
              <FieldError message={errors.infectionMoisture} />

              <label className="anomaly-risk-season-fields__checkbox">
                <input
                  type="checkbox"
                  checked={values.infectionApproximate}
                  onChange={(e) =>
                    setField('infectionApproximate', e.target.checked)
                  }
                />
                {t('anomaly.form.fields.infection_approximate')}
              </label>

              <TextArea
                id="infection-sources"
                label={t('anomaly.form.fields.infection_sources')}
                value={values.infectionSources}
                error={errors.infectionSources}
                placeholder={t(
                  'anomaly.form.fields.infection_sources_placeholder'
                )}
                onChange={(v) => setField('infectionSources', v)}
              />
            </>
          )}
        </div>
      )}
    </div>
  );
}

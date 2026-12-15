import type { JSX } from 'react';

import { t } from '../../../../../i18n/core/t';
import Icon from '../../../../../shared/components/Icon/Icon';
import { formatDateTime } from './weatherFormat';

import './weatherNotice.css';

export interface WeatherStaleNoticeProps {
  readonly generatedAt: string;
}

export default function WeatherStaleNotice({
  generatedAt
}: WeatherStaleNoticeProps): JSX.Element {
  return (
    <output className="weather-notice weather-notice--warning">
      <Icon name="warning" decorative className="weather-notice__icon" />
      <span>
        <span className="weather-notice__title">
          {t('weather.stale.title')}
        </span>
        <span className="weather-notice__text">
          {t('weather.stale.description', {
            date: formatDateTime(generatedAt)
          })}
        </span>
      </span>
    </output>
  );
}

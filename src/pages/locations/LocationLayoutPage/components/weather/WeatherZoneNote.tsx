import type { JSX } from 'react';

import { t } from '../../../../../i18n/core/t';
import Icon from '../../../../../shared/components/Icon/Icon';

import './weatherNotice.css';

export default function WeatherZoneNote(): JSX.Element {
  return (
    <p className="weather-notice weather-notice--info weather-notice--compact">
      <Icon name="info" decorative className="weather-notice__icon" />
      <span className="weather-notice__text">{t('weather.zone.note')}</span>
    </p>
  );
}

import type { JSX } from 'react';

import { t } from '../../../../../i18n/core/t';
import Button from '../../../../../shared/components/Button/Button';
import Icon from '../../../../../shared/components/Icon/Icon';

import './weatherMissingCoordinates.css';

export default function WeatherMissingCoordinates(): JSX.Element {
  return (
    <div className="weather-missing" role="note">
      <Icon name="public" decorative className="weather-missing__icon" />
      <h3 className="weather-missing__title">{t('weather.missing.title')}</h3>
      <p className="weather-missing__text">
        {t('weather.missing.description')}
      </p>
      <Button variant="primary" to="/locations">
        {t('weather.missing.action')}
      </Button>
    </div>
  );
}

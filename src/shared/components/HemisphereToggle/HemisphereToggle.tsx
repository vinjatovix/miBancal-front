import { t } from '../../../i18n/core/t';
import './hemisphereToggle.css';

export interface HemisphereToggleProps {
  readonly value: 'north' | 'south';
  readonly onChange: (value: 'north' | 'south') => void;
}

export function HemisphereToggle({ value, onChange }: HemisphereToggleProps) {
  return (
    <div className="hemisphere-toggle">
      <button
        type="button"
        className={
          value === 'north'
            ? 'hemisphere-toggle__btn hemisphere-toggle__btn--active'
            : 'hemisphere-toggle__btn'
        }
        onClick={() => onChange('north')}
      >
        {t('plant.hemisphere.north')}
      </button>

      <button
        type="button"
        className={
          value === 'south'
            ? 'hemisphere-toggle__btn hemisphere-toggle__btn--active'
            : 'hemisphere-toggle__btn'
        }
        onClick={() => onChange('south')}
      >
        {t('plant.hemisphere.south')}
      </button>
    </div>
  );
}

export default HemisphereToggle;

import { t } from '../../../../../i18n/core/t';
import type { I18nKey } from '../../../../../i18n/core/types';

const WMO_CODE_KEYS: Record<number, I18nKey> = {
  0: 'weather.wmo.code_0',
  1: 'weather.wmo.code_1',
  2: 'weather.wmo.code_2',
  3: 'weather.wmo.code_3',
  45: 'weather.wmo.code_45',
  48: 'weather.wmo.code_48',
  51: 'weather.wmo.code_51',
  53: 'weather.wmo.code_53',
  55: 'weather.wmo.code_55',
  56: 'weather.wmo.code_56',
  57: 'weather.wmo.code_57',
  61: 'weather.wmo.code_61',
  63: 'weather.wmo.code_63',
  65: 'weather.wmo.code_65',
  66: 'weather.wmo.code_66',
  67: 'weather.wmo.code_67',
  71: 'weather.wmo.code_71',
  73: 'weather.wmo.code_73',
  75: 'weather.wmo.code_75',
  77: 'weather.wmo.code_77',
  80: 'weather.wmo.code_80',
  81: 'weather.wmo.code_81',
  82: 'weather.wmo.code_82',
  85: 'weather.wmo.code_85',
  86: 'weather.wmo.code_86',
  95: 'weather.wmo.code_95',
  96: 'weather.wmo.code_96',
  99: 'weather.wmo.code_99'
};

export function formatWeatherCode(code?: number): string | null {
  if (typeof code !== 'number') {
    return null;
  }
  const key = WMO_CODE_KEYS[code];
  if (!key) {
    return String(code);
  }
  return t(key);
}

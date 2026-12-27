import type { JSX } from 'react';

import { t } from '../../../../../i18n/core/t';
import { useGoneLocationRefresh } from '../../../../../shared/hooks/useGoneLocationRefresh';

export default function GoneLocationNotice(): JSX.Element {
  useGoneLocationRefresh();
  return <output>{t('location.form.errors.gone')}</output>;
}

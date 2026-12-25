import { registerMessages } from '../core/registry';

export const cropDetailsMessages = {
  cropDetails: {
    sowingDay: {
      label: 'Día de siembra',
      planned: 'Siembra prevista para el {day}',
      required: 'Elige el día de siembra'
    }
  }
} as const;

registerMessages(cropDetailsMessages);

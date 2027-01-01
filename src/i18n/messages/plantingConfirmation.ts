import { registerMessages } from '../core/registry';

export const plantingConfirmationMessages = {
  plantingConfirmation: {
    action: 'Ya lo he plantado',
    to_log: 'Para anotar en el cuaderno: {count} plantones, {days}',
    to_log_one: 'Para anotar en el cuaderno: 1 plantón, {days}',
    several_days: 'del {first} al {last}',
    unsaved_changes: 'Guarda o descarta los cambios antes de confirmarlo',
    confirmed: '{count} plantones anotados en el cuaderno',
    confirmed_one: '1 plantón anotado en el cuaderno',
    unconfirmed: 'Sin confirmar: {beds}',
    changed_elsewhere:
      'El bancal ha cambiado en otro sitio. Revisa los datos y vuelve a pulsar «Ya lo he plantado».',
    error: 'No se han podido anotar los plantones. Inténtalo de nuevo.'
  }
} as const;

registerMessages(plantingConfirmationMessages);

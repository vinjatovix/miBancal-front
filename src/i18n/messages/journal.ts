import { registerMessages } from '../core/registry';

export const journalMessages = {
  journal: {
    page: {
      title: 'Diario'
    },
    tabs: {
      group: 'Paneles del diario',
      log: 'Cuaderno',
      agenda: 'Agenda'
    },
    bed: {
      label: 'Bancal',
      all: 'Todos los bancales',
      loading: 'Cargando bancales…',
      unavailable: 'Bancal no disponible'
    },
    gardenFilter: {
      label: 'Huertos',
      all: 'Todos los huertos',
      own: 'Mis huertos',
      shared: 'Compartidos conmigo'
    },
    sharing: {
      badge: 'Compartido',
      badgeWithOwner: 'Compartido por {owner}',
      deletedAccount: 'una cuenta borrada',
      loadError: 'No hemos podido cargar los huertos compartidos.',
      bedOptionWithOwner: '{base} ({owner})',
      bedOptionWithoutOwner: '{base} (Compartido)'
    },
    filters: {
      dates: 'Fechas',
      from: 'Desde',
      to: 'Hasta',
      rangeError: 'La fecha de inicio debe ser anterior o igual a la de fin.',
      lastSevenDays: 'Últimos 7 días'
    }
  }
} as const;

registerMessages(journalMessages);

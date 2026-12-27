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
    }
  }
} as const;

registerMessages(journalMessages);

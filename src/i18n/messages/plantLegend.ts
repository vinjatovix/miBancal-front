import { registerMessages } from '../core/registry';

export const plantLegendMessages = {
  plantLegend: {
    title: 'Plantas de {bed}',
    layer: 'Números de las plantas',
    row_label: 'Resaltar {name}: {count}',
    chosen: '{name}: {count}',
    planned: '{count} previstas',
    planned_one: '1 prevista',
    harvested: '{count} cosechadas',
    harvested_one: '1 cosechada',
    dead: '{count} muertas',
    dead_one: '1 muerta'
  }
} as const;

registerMessages(plantLegendMessages);

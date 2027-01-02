import { registerMessages } from '../core/registry';

export const gardenPdfMessages = {
  gardenPdf: {
    grids_section: 'Mallas de siembra',
    subtitle: '{name} · {date}',
    overview: 'Plano general',
    page_number: '{current} / {total}',
    size_sides: '{width} × {height} cm',
    size_diameter: 'Ø {diameter} cm',
    scale: 'Escala 1:{denominator}. Imprime al 100 % para medir con una regla.',
    scale_bar_unit: '{value} m',
    scale_bar_unit_cm: '{value} cm',
    areas: {
      title: 'Superficies',
      cultivated: 'Cultivada',
      occupied: 'Ocupada',
      occupied_hint: 'El rectángulo que abarca todo.'
    },
    seeds_hint:
      'Cada círculo es un golpe y puede llevar varias semillas. La tabla las cuenta todas.',
    unfit: 'No caben en el dibujo',
    facts: {
      size: 'Medidas',
      area: 'Superficie',
      depth: 'Profundidad',
      type: 'Tipo',
      environment: 'Entorno',
      direction: 'Orientación'
    },
    directionValues: {
      north_south: 'Norte-sur',
      northeast_southwest: 'Nordeste-suroeste',
      east_west: 'Este-oeste',
      northwest_southeast: 'Noroeste-sureste'
    },
    presenceValues: {
      planted: 'Plantada',
      planned: 'Prevista, aún sin plantar',
      toRemove: 'Muerta o cosechada, sin retirar'
    },
    grid: {
      legend: 'Malla: {lines}.',
      first: 'línea continua cada {step} cm',
      second: 'de trazos cada {step} cm',
      third: 'de trazos cortos cada {step} cm',
      fourth: 'de puntos cada {step} cm',
      too_fine: 'A esta escala no cabe la malla de {steps} cm.'
    },
    table: {
      title: 'Plantas',
      number: 'N.º',
      plant: 'Planta',
      spacing: 'Separación',
      planted: 'Plantadas',
      planned: 'Previstas',
      toRemove: 'Por retirar',
      total: 'Total'
    }
  }
} as const;

registerMessages(gardenPdfMessages);

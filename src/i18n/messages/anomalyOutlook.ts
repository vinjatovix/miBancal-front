import { registerMessages } from '../core/registry';

export const anomalyOutlookMessages = {
  anomalyOutlook: {
    panel: {
      loading:
        'Calculando la perspectiva de tu zona. La primera consulta puede tardar unos segundos.'
    },
    unavailable: {
      noSiteCoordinates: {
        title: 'Fija la ubicación en el mapa',
        text: 'Para calcular qué plagas vigilar necesitamos saber dónde está la ubicación.'
      },
      unknown: {
        title: 'Perspectiva no disponible',
        text: 'La perspectiva de plagas no está disponible para esta ubicación.'
      },
      action: 'Ir a ubicaciones'
    },
    header: {
      title: 'Plagas y enfermedades en tu zona',
      asOf: 'Datos del {date}',
      orientative:
        'Orientativo: las fechas indican cuándo empezar a vigilar, no cuándo aparecerá la plaga.',
      southern: 'En tu hemisferio las fechas son aproximadas.'
    },
    list: {
      label: 'Plagas que vigilar',
      quietLabel: 'Plagas sin atención por ahora',
      unratedLabel: 'Plagas sin nivel de atención disponible',
      quietGroup: 'Sin atención por ahora ({count})',
      allQuiet: 'Ninguna plaga pide atención ahora ni pronto según el clima.',
      empty: 'No hay plagas con modelo de emergencia en el catálogo.'
    },
    card: {
      degreeDays: '{value} grados-día acumulados desde el {countFrom}',
      degreeDaysHelp:
        'Es el calor sumado día a día. Cada vuelo, una nueva tanda de adultos, llega al alcanzar cierta cantidad.',
      notStarted:
        'El recuento empieza el {countFrom}; las fechas se calculan desde ese día.',
      missingWeather_one:
        'Faltan datos del tiempo de 1 día: el calor acumulado puede ser menor que el real.',
      missingWeather_other:
        'Faltan datos del tiempo de {count} días: el calor acumulado puede ser menor que el real.',
      approximate: 'Aproximado'
    },
    flights: {
      label: 'Vuelos de {name}',
      generations: {
        first: 'Primer vuelo',
        second: 'Segundo vuelo',
        third: 'Tercer vuelo',
        fourth: 'Cuarto vuelo',
        fifth: 'Quinto vuelo',
        other: 'Vuelo {generation}'
      },
      states: {
        expected: 'Por llegar',
        underway: 'En curso',
        over: 'Terminado',
        unknown: 'Estado no disponible'
      },
      ended: 'Terminó el {date}',
      started: 'Empezó el {date}'
    },
    threshold: {
      line: '{point}: {phrase}',
      points: {
        start: 'Empieza a vigilar',
        peak: 'Momento de más presencia',
        end: 'Deja de aparecer',
        unknown: 'Momento no disponible'
      },
      situations: {
        reached: 'alcanzado el {date} ({distance})',
        forecast: 'previsto el {date} ({distance})',
        range:
          'entre el {from} y el {to}, según las temperaturas habituales de la zona',
        rangeOpen:
          'a partir del {from}; podría retrasarse más allá del {after}',
        noDate: 'sin fecha: {reason}',
        unknown: 'no disponible'
      },
      noDateReasons: {
        weatherHistoryIncomplete: 'faltan datos del tiempo de demasiados días',
        typicalTemperaturesUnavailable:
          'todavía no hay temperaturas habituales de la zona',
        notReachedWithinYear: 'no se alcanza en el próximo año',
        unknown: 'no disponible'
      },
      distance: {
        today: 'hoy',
        tomorrow: 'mañana',
        inDays: 'dentro de {count} días',
        daysAgo_one: 'hace 1 día',
        daysAgo_other: 'hace {count} días',
        unknown: 'distancia no disponible'
      }
    },
    detail: {
      toggle: 'Ver grados-día de cada momento',
      value: '{value} grados-día'
    },
    attention: {
      prefix: 'Atención:',
      now: 'Ahora',
      soon: 'Pronto',
      watch: 'Vigilar',
      none: 'Nada por ahora',
      unknown: 'No disponible'
    },
    remedies: {
      title: 'Remedios',
      empty: 'No hay remedios enlazados en el catálogo.',
      purposes: {
        preventive: 'preventivo',
        curative: 'curativo',
        unknown: 'no disponible'
      }
    }
  }
} as const;

registerMessages(anomalyOutlookMessages);

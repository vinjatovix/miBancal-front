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
    sections: {
      emergence: { title: 'Plagas que empiezan a aparecer' },
      weatherRisks: { title: 'Riesgos por el clima' }
    },
    weatherRisks: {
      section: {
        reminder:
          '«En temporada» quiere decir que el tiempo permite la enfermedad o plaga, y «condiciones de infección», que el tiempo cumple los criterios publicados durante los días seguidos necesarios. Ninguna de las dos quiere decir que tus cultivos la tengan.',
        approximateNote:
          'Las marcadas como «Aproximado» tienen la temporada o los criterios aproximados.',
        southernNote:
          'En tu hemisferio, además, la temporada se desplaza seis meses.',
        seasonOnlyNote:
          'De las marcadas como «Solo temporada» no hay criterios publicados para sus condiciones de infección: solo se sabe si están en temporada.',
        empty:
          'No hay enfermedades ni plagas con temporada de riesgo en el catálogo.'
      },
      legend: {
        title: 'Cómo leer los días',
        inSeason: 'En temporada',
        outOfSeason: 'Fuera de temporada, o sin temperatura media conocida',
        met: 'Cumple los criterios',
        withoutWeather: 'Sin datos del tiempo',
        unknown: 'No disponible',
        event:
          'Condiciones de infección: días seguidos que cumplen los criterios',
        today: 'Hoy: los días anteriores son pasados; desde hoy, previsión'
      },
      list: {
        label: 'Enfermedades y plagas que vigilar',
        allQuiet:
          'Ninguna enfermedad ni plaga está en temporada ni tiene condiciones de infección en los días mostrados.',
        quietGroup: 'Sin atención por ahora ({count})',
        quietLabel: 'Enfermedades y plagas sin atención por ahora',
        unratedLabel: 'Enfermedades y plagas sin nivel de atención disponible'
      },
      card: {
        categories: {
          disease: 'Enfermedad',
          pest: 'Plaga'
        },
        seasonOnly: 'Solo temporada',
        missingWeatherWithCriteria_one:
          'Faltan datos del tiempo de 1 día: ese día podría estar en temporada o haber condiciones de infección que no se ven.',
        missingWeatherWithCriteria_other:
          'Faltan datos del tiempo de {count} días: en esos días podría estar en temporada o haber condiciones de infección que no se ven.',
        missingWeatherSeasonOnly_one:
          'Faltan datos del tiempo de 1 día: ese día podría estar en temporada sin que se vea.',
        missingWeatherSeasonOnly_other:
          'Faltan datos del tiempo de {count} días: en esos días podría estar en temporada sin que se vea.',
        forecastWithoutWeather:
          'No hay datos del tiempo para los próximos días.',
        noStrip: 'No hay datos del tiempo de estos días.'
      },
      season: {
        current: 'En temporada: inspecciona',
        pastOnly: 'Estuvo en temporada estos días: inspecciona',
        none: 'Ninguno de los días mostrados está en temporada'
      },
      strip: {
        label: 'Días del {first} al {last}',
        day: '{date}, {timeframe}: {season}',
        sentence: '{text}.',
        todayMark: 'Hoy',
        inEvent: 'dentro de unas condiciones de infección',
        weekdays: {
          monday: 'L',
          tuesday: 'M',
          wednesday: 'X',
          thursday: 'J',
          friday: 'V',
          saturday: 'S',
          sunday: 'D'
        },
        timeframes: {
          past: 'pasado',
          today: 'hoy',
          forecast: 'previsión'
        },
        season: {
          in: 'en temporada',
          out: 'fuera de temporada'
        },
        infection: {
          met: 'cumple los criterios',
          notMet: 'no cumple los criterios',
          withoutWeather: 'sin datos del tiempo',
          unknown: 'estado de los criterios no disponible'
        }
      },
      events: {
        title: 'Condiciones de infección: inspecciona o protege',
        foldedGroup: 'Condiciones de infección ya terminadas ({count})',
        noEvents: {
          someDaysMet:
            'Algún día cumple los criterios, pero no los días seguidos necesarios para condiciones de infección.',
          noDaysMet: 'No hay condiciones de infección en los días mostrados.'
        },
        timing: {
          ended: 'Terminaron el {date}',
          underWay: 'En curso',
          expected: 'Previstas según la previsión del tiempo',
          unknown: 'Momento no disponible'
        },
        phrase: {
          general:
            '{from}; días seguidos necesarios el {requirementMetOn} ({distance}); {until}.',
          sameDay:
            '{from}, ya con los días seguidos necesarios ({distance}); {until}.',
          from: 'Desde el {date}',
          fromEarlier: 'Desde el {date} (pudo empezar antes)',
          until: 'hasta el {date}',
          untilLater: 'hasta el {date} (puede seguir después)'
        }
      }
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
        notReachedWithinYear: 'no llega esta temporada',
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
    },
    filters: {
      scopeLabel: 'Ámbito de la perspectiva',
      scopeAll: 'Toda la zona',
      scopeCrops: 'Mis cultivos',
      bedLabel: 'Bancal',
      allBeds: 'Todos los bancales'
    },
    affectedCrops: {
      title: 'Cultivos amenazados',
      instances: '{count} ejemplares',
      noLivingCropsThreatened: 'No amenaza a ninguno de tus cultivos vivos',
      noCropsThreatenedInBed: 'No amenaza a los cultivos de este bancal',
      warnings: {
        greenhouseBadge: 'Invernadero',
        greenhouse:
          'En invernadero: el clima exterior puede subestimar las condiciones reales de temperatura y humedad.'
      }
    },
    cropsWithoutAnomaly: {
      title: 'Sin información todavía',
      warning:
        'Que estas plantas no tengan plagas o enfermedades catalogadas todavía no significa que no tengan riesgo: vigila su evolución igualmente.'
    },
    indoorNotice: {
      title: 'Bancales de interior aislados del clima',
      description:
        'Los cultivos en bancales de interior no reciben estimaciones meteorológicas de plagas y enfermedades al estar protegidos de la intemperie. Inspecciónalos manualmente.',
      titleSingle: 'Bancal de interior aislado del clima',
      descriptionSingle:
        'Este bancal de interior no recibe estimaciones meteorológicas de plagas y enfermedades al estar protegido de la intemperie. Inspecciónalo manualmente.'
    },
    emptyStates: {
      noLivingCropsInLocation: {
        title: 'Sin cultivos registrados',
        description:
          'No hay cultivos vivos en esta ubicación para contrastar con las plagas de la zona. Consulta «Toda la zona» o añade cultivos en el plano.'
      },
      noLivingCropsInBed: {
        title: 'Sin cultivos en este bancal',
        description:
          'El bancal seleccionado no tiene cultivos vivos activos actualmente.'
      },
      noThreatsInScope: {
        title: 'Sin amenazas activas para tus cultivos',
        description:
          'Ninguna de las plagas o enfermedades con seguimiento meteorológico activo en la zona amenaza actualmente a tus cultivos plantados.'
      }
    }
  }
} as const;

registerMessages(anomalyOutlookMessages);

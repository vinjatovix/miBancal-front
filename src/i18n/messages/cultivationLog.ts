import { registerMessages } from '../core/registry';

export const cultivationLogMessages = {
  cultivationLog: {
    page: {
      title: 'Cuaderno de cultivo',
      intro: 'Apunta lo que haces en tu huerto y consúltalo después.',
      record: 'Anotar labor'
    },
    type: {
      unknown: 'Labor no disponible'
    },
    handover: {
      departureByReader: 'Entregaste «{item}»',
      departureByOther: '{name} entregó «{item}»',
      arrivalByReader: 'Trajiste «{item}»',
      arrivalByOther: '{name} trajo «{item}»',
      deletedAccount: 'Una cuenta borrada',
      someone: 'Alguien'
    },
    method: {
      soil: 'Al suelo',
      foliar: 'Foliar',
      fertigation: 'Con el riego'
    },
    kind: {
      formation: 'De formación',
      maintenance: 'De mantenimiento',
      rejuvenation: 'De rejuvenecimiento'
    },
    intensity: {
      low: 'Baja',
      moderate: 'Moderada',
      high: 'Alta'
    },
    target: {
      pest: 'Plaga',
      fungus: 'Hongo',
      disease: 'Enfermedad'
    },
    material: {
      straw: 'Paja',
      leaves: 'Hojas',
      grassClippings: 'Césped cortado',
      woodChips: 'Astillas de madera',
      compost: 'Compost',
      cardboard: 'Cartón',
      film: 'Plástico o malla',
      other: 'Otro'
    },
    soilMethod: {
      digging: 'Cavar',
      ploughing: 'Arar',
      tilling: 'Pasar el rotovátor',
      loosening: 'Airear con horca',
      raking: 'Rastrillar',
      other: 'Otro'
    },
    day: {
      today: 'Hoy',
      yesterday: 'Ayer'
    },
    entry: {
      name: '{type}, {place}',
      retired: 'retirado',
      sownAt: 'sembrado el {date}',
      bedDeleted: 'borrado',
      bedRenamed: '{recorded} (ahora «{current}»)',
      bedUnavailable: 'bancal no disponible',
      cropUnavailable: 'cultivo no disponible',
      plantUnavailable: 'planta no disponible',
      plantCountOne: '1 planta',
      plantCount: '{count} plantas',
      speciesCount: '{count} especies',
      cropSetSubject: '{species} · {count} plantas',
      loading: 'Cargando…',
      unsharedGarden: 'Un huerto no compartido contigo',
      unavailable: 'no disponible',
      noAmount: 'sin cantidad',
      notInCatalog: '{slug} (ya no está en el catálogo)',
      liters: '{value} l',
      grams: '{value} g',
      quantity: '{value} {unit}',
      bedInLocation: '{bed} · {location}',
      author: 'Anotada por {name}',
      labels: {
        amount: 'Cantidad',
        product: 'Producto',
        method: 'Método',
        concentration: 'Concentración',
        kind: 'Clase',
        intensity: 'Intensidad',
        target: 'Objetivo',
        material: 'Material',
        soilMethod: 'Modo',
        anomaly: 'Anomalía',
        recovered: 'Anomalía superada',
        fromBed: 'Desde',
        toBed: 'Hasta',
        plants: 'Plantas',
        nursery: 'Vivero'
      },
      delete: 'Borrar',
      deleteOnCrop: 'Borrar {type} de {subject} del {date} en {bed}',
      deleteOnBed: 'Borrar {type} del {date} en {bed}',
      deleteOnHandedBed: 'Borrar {type} de «{item}» del {date}'
    },
    filters: {
      region: 'Filtros del cuaderno',
      type: 'Tipo de labor',
      allTypes: 'Todas',
      all: 'Todos',
      clear: 'Quitar filtros',
      cropUnavailable: 'Cultivo no disponible',
      plantHint: 'Elige una planta para aplicar el filtro.'
    },
    picker: {
      bed: 'Bancal',
      crop: 'Cultivo',
      plant: 'Planta',
      active: 'Activos',
      retired: 'Retirados',
      choose: 'Elige una opción',
      plantOption: 'Planta {number} · sembrada el {date}',
      plantCount: '{count} plantas'
    },
    form: {
      title: 'Anotar labor',
      scope: '¿Para qué es?',
      scopeBed: 'Todo el bancal',
      scopeCrops: 'Un cultivo',
      scopeInstance: 'Una planta',
      type: 'Labor',
      day: 'Día',
      species: 'Especie',
      speciesOptional: 'Especie (opcional)',
      otherSpecies: 'Otra planta del catálogo',
      speciesSearch: 'Buscar otra planta',
      details: 'Detalles de {type}',
      liters: 'Litros (opcional)',
      grams: 'Gramos (opcional)',
      catalogProduct: 'Producto del catálogo',
      otherProduct: 'Otro producto',
      productHint: 'Elige un producto o escribe su nombre.',
      method: 'Método',
      amount: 'Cantidad (opcional)',
      amountUnit: 'Unidad de la cantidad',
      concentration: 'Concentración (opcional)',
      concentrationUnit: 'Unidad de la concentración',
      kind: 'Clase (opcional)',
      intensity: 'Intensidad (opcional)',
      target: 'Objetivo',
      material: 'Material (opcional)',
      soilMethod: 'Modo (opcional)',
      anomaly: 'Anomalía (opcional)',
      recoveryHint:
        'La planta o el bancal ha superado una plaga o enfermedad. Sus tratamientos pendientes se descartan.',
      recoveredAnomaly: 'Anomalía superada',
      notes: 'Notas (opcional)',
      none: 'Sin indicar',
      noCrops: 'Este bancal no tiene cultivos para elegir.',
      noCropsThatDay: 'Ese día no había cultivos en este bancal.',
      onlyPlannedCrops:
        'Los cultivos de este bancal están previstos para más adelante. Podrás elegirlos cuando llegue su día.',
      recordForBed: 'Anotar en todo el bancal',
      cancel: 'Cancelar',
      save: 'Guardar',
      errors: {
        bedId: 'Elige un bancal.',
        plantInstanceId: 'Elige una planta.',
        cropKey: 'Elige un cultivo.',
        plantInstanceIds: 'Elige un cultivo con plantas.',
        plantInstanceGroup: 'Elige una planta.',
        type: 'Elige una labor.',
        date: 'Elige un día.',
        plantId: 'Elige la especie que cosechaste.',
        product: 'Elige un producto del catálogo o escribe otro.',
        method: 'Elige un método.',
        target: 'Elige un objetivo.',
        anomalySlug: 'Elige la anomalía que se ha superado.',
        invalidDate: 'El día debe tener formato AAAA-MM-DD.',
        futureDate: 'El día no puede ser futuro.',
        cropGone:
          'Ese día el cultivo ya no estaba en el bancal. Su último día fue el {date}.',
        cropInactiveOnDate:
          'Ese día no había plantas de este cultivo en el bancal.',
        harvestSpeciesMismatch:
          'Todas las plantas cosechadas deben ser de la misma especie.',
        emptyCropSet: 'El cultivo elegido no tiene plantas ese día.',
        cropSetTooLarge:
          'El cultivo elegido no puede tener más de 1000 plantas.',
        invalidQuantity: 'Escribe un número mayor que 0 o deja el campo vacío.',
        thousandsSeparator:
          'Escribe el número sin puntos de millar. Por ejemplo, 1000.',
        productNameTooLong: 'Escribe 120 caracteres como máximo.',
        notesTooLong: 'Escribe 1000 caracteres como máximo.'
      },
      serverErrors: {
        bedId: 'Revisa el bancal elegido.',
        plantInstanceId: 'Revisa la planta elegida.',
        plantInstanceIds: 'Revisa las plantas del cultivo elegido.',
        plantId: 'Revisa la especie: puede que ya no esté en el catálogo.',
        type: 'Revisa la labor elegida.',
        date: 'Revisa el día: no puede ser futuro.',
        cropDate:
          'Revisa el día: puede que el cultivo no estuviera en un bancal.',
        notes: 'Revisa las notas: caben 1000 caracteres como máximo.',
        quantity: 'Revisa el número: tiene que ser mayor que 0.',
        product: 'Revisa el producto: puede que ya no esté en el catálogo.',
        method: 'Revisa el método elegido.',
        kind: 'Revisa la clase de poda elegida.',
        intensity: 'Revisa la intensidad elegida.',
        material: 'Revisa el material elegido.',
        soilMethod: 'Revisa el modo elegido.',
        target: 'Revisa el objetivo: puede que no encaje con la anomalía.',
        anomalySlug: 'Revisa la anomalía: puede que ya no esté en el catálogo.'
      },
      fieldNames: {
        bedId: 'bancal',
        plantInstanceId: 'planta',
        plantInstanceIds: 'plantas',
        cropKey: 'cultivo',
        plantId: 'especie',
        type: 'labor',
        date: 'día',
        notes: 'notas',
        liters: 'litros',
        grams: 'gramos',
        product: 'producto',
        method: 'método',
        amount: 'cantidad',
        concentration: 'concentración',
        kind: 'clase',
        intensity: 'intensidad',
        material: 'material',
        soilMethod: 'modo',
        target: 'objetivo',
        anomalySlug: 'anomalía'
      }
    },
    loadErrors: {
      names: 'No hemos podido cargar todos los nombres.',
      beds: 'No hemos podido cargar tus bancales.',
      history: 'No hemos podido cargar los cultivos retirados.',
      plants: 'No hemos podido cargar las plantas del bancal.',
      gardenInputs: 'No hemos podido cargar los productos.',
      anomalies: 'No hemos podido cargar las anomalías.',
      nextPage: 'No hemos podido cargar más labores.',
      retry: 'Reintentar'
    },
    toast: {
      recorded: 'Labor anotada.',
      deleted: 'Labor borrada.',
      deletedAndReopened:
        'Labor borrada. Lo que cerró en la agenda vuelve a estar pendiente.',
      alreadyDeleted: 'Esa labor ya no existe.',
      deleteForbidden:
        'Solo puede borrar esta labor quien la anotó o la persona dueña del huerto.',
      recordError: 'No hemos podido guardar la labor.',
      deleteError: 'No hemos podido borrar la labor.',
      deleteConflict:
        'La labor cambió mientras la borrabas y sigue en el cuaderno. Vuelve a borrarla.',
      reviewFields: 'Revisa estos datos: {fields}.',
      reviewData: 'Revisa los datos de la labor.',
      bedMissing: 'Ese bancal ya no está disponible. Elige otro.',
      cropMissing: 'Ese cultivo ya no está disponible. Elige otro.',
      recordedWithOtherData:
        'La labor ya se anotó con los datos de antes. Para cambiarla, bórrala y anótala otra vez.',
      idTaken: 'No hemos podido guardar la labor. Vuelve a guardar.',
      unconfirmed:
        'No sabemos si la labor se ha guardado. Vuelve a guardar: no se duplicará.'
    },
    empty: {
      general: 'Aún no has anotado ninguna labor.',
      record: 'Anotar la primera labor',
      noBeds: 'Para anotar labores necesitas un bancal.',
      goToLocations: 'Ir a mis ubicaciones',
      filtered: 'Ninguna labor cumple estos filtros.',
      bed: 'Ninguna labor en este bancal.',
      gardenFilter: 'Ninguna labor en los huertos elegidos.',
      seeAllGardens: 'Ver todos los huertos'
    },
    loadMore: {
      action: 'Cargar más',
      added: '{count} labores más',
      addedOne: '1 labor más'
    },
    deletion: {
      title: '¿Borrar esta labor?',
      warning: 'El borrado es definitivo.',
      warningSowing:
        'Sus plantas siguen en el bancal, pero dejan de constar como sembradas aquí.',
      warningLineOnly:
        'Solo se borra la línea del cuaderno y no la podrás volver a anotar.',
      warningSeedlingPlanting:
        'Se borra la línea del cuaderno. Las plantas siguen marcadas como compradas. La línea volverá si corriges su día o su vivero, o si pulsas «Ya lo he plantado».',
      forEveryCrop: 'Se borrará para las {count} plantas.',
      summaryOnCrop: 'Vas a borrar: {type} de {subject} del {date} en {bed}.',
      summaryOnBed: 'Vas a borrar: {type} del {date} en {bed}.',
      summaryOnHandedBed: 'Vas a borrar: {type} de «{item}» del {date}.',
      reopenOne:
        'Al anotarla se cerró el recordatorio de {type} del {date}. Elige si vuelve a estar pendiente.',
      reopenMany:
        'Esta labor cerró {count} recordatorios. Elige si vuelven a estar pendientes.',
      otherSpeciesStay:
        'Si con él anotaste la cosecha de otras plantas, esas líneas se quedan en el cuaderno.',
      checkFailed:
        'No hemos podido comprobar si esta labor cerró algún recordatorio. Si la borras ahora, seguirán cerrados.',
      checking: 'Comprobando…',
      deleting: 'Borrando…',
      cancel: 'Cancelar',
      confirm: 'Borrar',
      confirmOnly: 'Solo borrar',
      confirmAndReopen: 'Borrar y volver a pendiente'
    }
  }
} as const;

registerMessages(cultivationLogMessages);

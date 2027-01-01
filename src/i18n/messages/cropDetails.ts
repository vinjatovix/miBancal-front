import { registerMessages } from '../core/registry';

export const cropDetailsMessages = {
  cropDetails: {
    title: 'Datos del cultivo',
    count_one: '1 cultivo',
    count: '{count} cultivos',
    open_hint: 'Ver y corregir sus datos',
    mixed: 'Varios valores',
    loading: 'Cargando los datos del cultivo…',
    saving: 'Espera a que se guarde el plano',
    saved_outdated: 'El plano está guardado. Falta actualizarlo',
    error: 'No se han podido cargar los datos del cultivo.',
    limit: {
      sown_transplant:
        '{name}: la siembra no puede ser posterior al primer trasplante, del {day}',
      sown_planted:
        '{name}: la siembra no puede ser posterior al día en que se plantó, el {day}',
      sown_germinated:
        '{name}: la siembra no puede ser posterior al día en que brotó, el {day}',
      sown_arrival:
        '{name}: la siembra no puede ser posterior al día en que llegó, el {day}',
      planted_transplant:
        '{name}: el día en que se plantó no puede ser posterior al primer trasplante, del {day}',
      planted_sown:
        '{name}: el día en que se plantó no puede ser anterior a la siembra, el {day}'
    },
    arrival: {
      day: 'Llegó el {day}',
      several_days: 'Día de llegada: varios valores',
      estimated: 'La fecha de siembra es estimada',
      several_estimates: 'Fecha de siembra estimada: varios valores'
    },
    sowingDay: {
      label: 'Día de siembra',
      planned: 'Siembra prevista para el {day}',
      required: 'Elige el día de siembra'
    },
    seedling: {
      estimated: 'La fecha de siembra es estimada',
      removes_lot: 'Al guardar se quitará el lote de semillas.'
    },
    origin: {
      label: '¿De dónde viene?',
      field: 'Origen',
      seed: 'Semilla, sembrada en el huerto',
      boughtSeedling: 'Plantón de vivero',
      other: 'Otro (esqueje, regalo, ya estaba)',
      seed_notice: 'Al guardar se anota en el cuaderno.',
      first_bed_notice:
        'Al guardar se anota en el cuaderno, en el bancal donde empezó.',
      leaves_log_notice: 'Al guardar, su siembra saldrá del cuaderno.',
      leaves_planting_log_notice:
        'Si su plantación ya está en el cuaderno, saldrá de él al guardar.',
      waits_planting_notice:
        'Cuando llegue el día, pulsa «Ya lo he plantado» para anotarlo en el cuaderno.',
      by_bed:
        'Si no eliges: «Semilla» en los semilleros y «Otro» en los demás bancales',
      blocked_future: 'No disponible: el día de siembra aún no ha llegado.',
      blocked_hole: 'No disponible: se sembró en un golpe.',
      seedling_in_hole:
        'Una semilla de un golpe no puede ser un plantón de vivero',
      blocked_arrival: 'No disponible: un cultivo recibido conserva su origen.'
    },
    fold: {
      summary: '{day} · {origin}',
      today: 'Hoy',
      no_day: 'Sin día',
      seed: 'Semilla',
      boughtSeedling: 'Plantón',
      other: 'Otro',
      by_bed: 'Según el bancal',
      change: 'Cambiar',
      change_what: 'el día y el origen',
      done: 'Listo'
    },
    plantedDay: {
      label: 'Día en que se plantó',
      planned: 'Plantación prevista para el {day}',
      required: 'Elige el día en que se plantó'
    },
    nursery: {
      label: 'Vivero',
      too_long: 'El vivero admite 100 caracteres como máximo'
    },
    variety: {
      label: 'Variedad',
      too_long: 'La variedad admite 100 caracteres como máximo'
    },
    notes: {
      label: 'Notas',
      too_long: 'Las notas admiten 1000 caracteres como máximo'
    },
    undo: {
      action: 'Deshacer',
      label: 'Deshacer los datos del cultivo'
    },
    eraseAll: {
      action: 'Borrar en todos',
      label: 'Borrar en todos: {field}',
      cancel: 'Cancelar',
      cancel_label: 'Cancelar el borrado en todos: {field}',
      pending: 'Se borrará en todos al guardar',
      announced: '{field}: se borrará en todos al guardar',
      cancelled: '{field}: varios valores'
    },
    lot: {
      label: 'Lote de semillas',
      none: 'Sin lote',
      blocked_plants: 'Elige cultivos de la misma planta para cambiar el lote',
      blocked_seedling: 'Un plantón de vivero no lleva lote de semillas',
      blocked_arrival: 'Un cultivo recibido no lleva lote de semillas'
    },
    duplicate: {
      loading: 'Espera a que carguen los datos del cultivo',
      incomplete:
        'Revisa las copias: puede faltarles la variedad o el origen «Semilla, sembrada en el huerto», porque no se han podido cargar los datos del cultivo.'
    },
    lost: {
      message:
        'Se ha descartado tu corrección porque el dato cambió en otro sitio. {items}',
      already_saved:
        'La planta ya estaba guardada, aunque no nos llegó la confirmación, y este cambio posterior no se guardó. Vuelve a hacerlo: {items}',
      item: '{name}: {field}'
    },
    rejected: {
      sownAt:
        'El servidor no acepta el día de siembra de {name}. Corrígelo y vuelve a guardar.',
      plantedAt:
        'El servidor no acepta el día en que se plantó {name}. Corrígelo y vuelve a guardar.',
      origin:
        'El servidor no acepta el origen de {name}. Corrígelo y vuelve a guardar.',
      nursery:
        'El servidor no acepta el vivero de {name}. Corrígelo y vuelve a guardar.',
      variety:
        'El servidor no acepta la variedad de {name}. Corrígela y vuelve a guardar.',
      notes:
        'El servidor no acepta las notas de {name}. Corrígelas y vuelve a guardar.'
    }
  }
} as const;

registerMessages(cropDetailsMessages);

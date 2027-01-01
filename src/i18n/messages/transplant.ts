import { registerMessages } from '../core/registry';

export const transplantMessages = {
  transplant: {
    action: {
      label: 'Trasplantar'
    },
    block: {
      unsaved: 'Guarda o descarta los cambios antes de trasplantar',
      no_candidates:
        'Selecciona al menos un cultivo vivo que ya esté en su bancal'
    },
    dialog: {
      title_many: 'Trasplantar {count} cultivos',
      title_one: 'Trasplantar {plant}',
      excluded_not_living: '{count} no están vivos y quedan fuera',
      excluded_not_living_one: '1 no está vivo y queda fuera',
      excluded_enters_later: '{count} entran después de hoy y quedan fuera',
      excluded_enters_later_one: '1 entra después de hoy y queda fuera',
      too_many:
        'Puedes trasplantar 1000 cultivos como máximo. Has elegido {count}. Quita cultivos de la selección.',
      cancel: 'Cancelar',
      place: 'Colocar en el plano',
      leave_unplaced: 'Dejar sin colocar',
      elsewhere:
        'Los cultivos entran sin sitio en el bancal de destino. Después los colocas en el plano de su ubicación.',
      elsewhere_one:
        'El cultivo entra sin sitio en el bancal de destino. Después lo colocas en el plano de su ubicación.',
      pricking_out: 'Se anotará como repicado'
    },
    day: {
      label: 'Día del trasplante',
      hint_range_one: 'Desde el {day}, cuando llegó a su bancal, hasta hoy',
      hint_range_many:
        'Desde el {day}, cuando llegó el último a su bancal, hasta hoy',
      hint_today: 'Elige hoy o un día anterior',
      error_required: 'Elige el día del trasplante',
      error_before_entry: 'El día no puede ser anterior al {day}',
      error_after_today: 'El día no puede ser posterior a hoy',
      error_server: 'El servidor no acepta este día. Elige otro día.'
    },
    destinations: {
      search: 'Buscar bancal o ubicación',
      search_placeholder: 'Buscar',
      group: 'Bancal de destino',
      loading: 'Cargando bancales…',
      empty: 'No tienes otros bancales donde trasplantar',
      no_results: 'Ningún bancal coincide con la búsqueda',
      option_elsewhere: '{bed} · {location}',
      kinds: {
        beds: 'Bancales',
        seedbeds: 'Semilleros',
        containers: 'Macetas'
      }
    },
    placing: {
      toolbar: 'Colocar el trasplante en {bed}',
      remaining: 'Quedan {count} por colocar',
      remaining_one: 'Queda 1 por colocar',
      all_placed: 'Todos colocados',
      hint_individual: 'Toca un punto de {bed} para colocar un cultivo',
      hint_single_row: 'Traza una línea en {bed} para colocar una hilera',
      hint_double_row: 'Traza una línea en {bed} para colocar una doble hilera',
      hint_staggered: 'Traza una línea en {bed} para colocar a tresbolillo',
      hint_seedbed: 'Toca un punto de {bed} para colocar los cultivos juntos',
      hint_seedbed_one: 'Toca un punto de {bed} para colocar el cultivo',
      next: 'Siguiente: {plant}',
      pending_group: '{plant} × {count}',
      pending_list: 'Cultivos por colocar',
      conflicts_list: 'Cultivos con conflicto',
      collision: '{plant} choca con otro cultivo',
      out_of_bounds: '{plant} queda fuera del bancal',
      change_destination: 'Cambiar destino',
      cancel: 'Cancelar',
      confirm: 'Confirmar trasplante',
      confirm_empty: 'Coloca al menos un cultivo antes de confirmar',
      confirm_conflicts: 'Corrige los cultivos con conflicto antes de confirmar'
    },
    pending: {
      title: 'Has colocado {placed} de {total} plantas',
      question: '¿Qué hacemos con las {count} que faltan?',
      question_one: '¿Qué hacemos con la que falta?',
      leave_in: 'Dejarlas en «{bed}»',
      leave_in_one: 'Dejarla en «{bed}»',
      leave: 'Dejarlas donde estaban',
      leave_one: 'Dejarla donde estaba',
      bring: 'Llevarlas sin colocar',
      bring_one: 'Llevarla sin colocar',
      keep_placing: 'Seguir colocando'
    },
    result: {
      title: 'Trasplante hecho',
      body: '{count} cultivos están ahora en {bed}, en {location}. Están sin sitio: colócalos en el plano de esa ubicación.',
      body_one:
        '1 cultivo está ahora en {bed}, en {location}. Está sin sitio: colócalo en el plano de esa ubicación.',
      link: 'Ir al plano de {location}',
      close: 'Cerrar'
    },
    toast: {
      moved: '{count} plantas trasplantadas a {bed}',
      moved_one: '1 planta trasplantada a {bed}',
      staying: '{moved}. {count} siguen en {origin}',
      staying_one: '{moved}. 1 sigue en {origin}',
      staying_unnamed: '{moved}. {count} siguen donde estaban',
      staying_unnamed_one: '{moved}. 1 sigue donde estaba',
      bringing: '{moved} y {count} más sin colocar',
      unplaced: '{moved}, sin colocar',
      bed_changed: 'Un bancal cambió en otro sitio. Revisa el plano.',
      crop_changed: 'Un cultivo cambió en otro sitio. Revisa la selección.'
    },
    failure: {
      out_of_bounds: 'Un cultivo queda fuera del bancal de destino.',
      collides_existing:
        'Un cultivo choca con otro cultivo del bancal de destino.',
      collides_internal: 'Dos cultivos del trasplante chocan entre sí.',
      not_living:
        'Un cultivo ya está cosechado o muerto. Quítalo de la selección.',
      different_owner:
        'El bancal de destino es de otra persona. Elige otro destino.',
      destination_gone:
        'Un cultivo o el bancal de destino ya no existe. Elige otro destino.',
      too_many: 'Solo puedes trasplantar 1000 cultivos de una vez.',
      validation: 'El servidor rechazó estos campos: {fields}',
      error: 'No se pudo hacer el trasplante. Inténtalo de nuevo.'
    },
    unplaced: {
      title: 'Cultivos sin sitio',
      select: 'Seleccionar {plant}',
      select_nth: 'Seleccionar {plant} ({position} de {total})',
      all: 'Todos',
      all_of_bed: 'Seleccionar todos los cultivos sin sitio de {bed}',
      choose: 'Marca los que quieras colocar',
      hint: 'Traza en {bed} para colocar {count} cultivos',
      hint_one: 'Traza en {bed} para colocar 1 cultivo',
      other_bed:
        'Los cultivos marcados son de otro bancal: {bed}. Traza allí para colocarlos.',
      partial: 'Cultivos colocados: {placed} de {total}. Faltan {missing}.',
      partial_one: 'Cultivos colocados: {placed} de {total}. Falta 1.',
      none_fits: 'Ningún cultivo cabe en el trazo. Faltan {missing}.',
      none_fits_one: 'El cultivo no cabe en el trazo. Falta 1.',
      count_suffix: '{count} sin sitio'
    },
    hole: {
      seeds_group: 'Semillas para trasplantar',
      seed: 'Trasplantar la semilla {n}',
      marked: '{count} semillas marcadas para trasplantar',
      marked_one: '1 semilla marcada para trasplantar'
    }
  }
} as const;

registerMessages(transplantMessages);

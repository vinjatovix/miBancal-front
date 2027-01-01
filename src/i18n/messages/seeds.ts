import { registerMessages } from '../core/registry';

export const seedsMessages = {
  seeds: {
    page: {
      title: 'Semillas',
      intro: 'Gestiona tus lotes de semillas para usarlos al sembrar.',
      create: 'Registrar lote',
      filter_plant: 'Filtrar por planta',
      clear_filter: 'Quitar filtro',
      empty_title: 'No tienes lotes de semillas',
      empty_description:
        'Registra tu primer sobre o cosecha de semillas para llevar el seguimiento.',
      empty_action: 'Registrar lote',
      error_title: 'No se pudieron cargar tus lotes de semillas',
      error_retry: 'Reintentar'
    },
    status: {
      expired: 'Caducado',
      plant_unavailable: 'Planta no disponible'
    },
    origin: {
      label: 'Origen',
      purchased: 'Comprado',
      own: 'Propio',
      exchange: 'Intercambio'
    },
    form: {
      create_title: 'Registrar lote de semilla',
      edit_title: 'Editar lote de semilla',
      plant: 'Planta',
      plant_placeholder: 'Buscar planta...',
      variety: 'Variedad',
      variety_placeholder: 'Ej. Maravilla de cuatro estaciones',
      supplier: 'Proveedor',
      supplier_placeholder: 'Ej. Vivero del barrio',
      season: 'Temporada',
      season_placeholder: 'Ej. 2026',
      purchasedAt: 'Fecha de compra',
      harvestedAt: 'Fecha de cosecha',
      expiresAt: 'Fecha de caducidad',
      notes: 'Notas',
      notes_placeholder: 'Anotaciones sobre este sobre o cosecha...',
      submit_create: 'Guardar lote',
      submit_edit: 'Guardar cambios',
      cancel: 'Cancelar'
    },
    errors: {
      plant_required: 'Debes seleccionar una planta.',
      origin_required: 'Debes seleccionar el origen.',
      variety_too_long: 'La variedad no puede tener más de 100 caracteres.',
      supplier_too_long: 'El proveedor no puede tener más de 100 caracteres.',
      season_too_long: 'La temporada no puede tener más de 50 caracteres.',
      notes_too_long: 'Las notas no pueden tener más de 1000 caracteres.',
      invalid_date: 'La fecha no tiene un formato válido.',
      conflict_version:
        'El lote ha cambiado en otra sesión. Se han recargado los datos.',
      not_found: 'Este lote ya no está disponible.',
      conflict_create:
        'No se pudo registrar el lote. Revisa los datos del formulario.',
      server_fields: 'Revisa los campos indicados: {fields}'
    },
    deleteDialog: {
      title: 'Borrar lote de semilla',
      description:
        '¿Quieres borrar este lote de semilla? Los cultivos ya sembrados con este lote no se borrarán.',
      confirm: 'Borrar lote',
      cancel: 'Cancelar'
    },
    sowing: {
      seeds_per_hole: 'Semillas por golpe',
      seeds_per_hole_invalid: 'Introduce un entero del 1 al 20.',
      calculating: 'Calculando…',
      no_space: 'No hay sitio para todas las semillas del golpe.',
      mark_aria_label: 'Golpe de {count} semillas',
      panel_title: 'Golpe de semillas',
      seed_row: 'Semilla {number}',
      remove_mistake: 'Borrar',
      remove_mistake_description:
        'Para una semilla sembrada por error. Se borra sin dejar rastro y no cuenta para la rotación.',
      thin: 'Aclarar…',
      thin_description:
        'Para una plántula sobrante o una semilla que no germinó. No cuenta para la rotación.',
      lot_label: 'Lote de semilla',
      lot_none: 'Ninguno',
      lots_loading: 'Cargando lotes…',
      lots_empty: 'Sin lotes',
      lots_error: 'Error al cargar lotes',
      lots_retry: 'Reintentar',
      lot_expired_tag: 'Caducado',
      lot_expires: 'Caduca el {day}',
      lot_expired_on: 'Caducó el {day}',
      lot_unavailable: 'Lote no disponible',
      lot_deleted_notice:
        'El lote ya no está disponible; se guardará sin lote.',
      rejected_dialog_title: 'Lote de semilla no disponible',
      rejected_dialog_description:
        'Algunos lotes de semilla seleccionados ya no existen. Elige un nuevo lote o selecciona «Ninguno» para sembrar sin lote. Después, guarda los cambios.',
      rejected_dialog_submit: 'Aplicar',
      rejected_dialog_cancel: 'Cancelar'
    }
  }
} as const;

registerMessages(seedsMessages);

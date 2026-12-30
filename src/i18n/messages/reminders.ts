import { registerMessages } from '../core/registry';

export const remindersMessages = {
  reminder: {
    page: {
      title: 'Agenda',
      intro: 'Planifica y sigue el cuidado de tus cultivos.',
      create: 'Nuevo recordatorio'
    },
    unavailable: 'No disponible',
    type: {
      watering: 'Riego',
      fertilization: 'Abonado',
      pruning: 'Poda',
      treatment: 'Tratamiento',
      rotation: 'Rotación',
      harvest: 'Cosecha',
      transplant: 'Trasplante',
      unknown: 'Tipo no disponible'
    },
    status: {
      pending: 'Pendiente',
      completed: 'Completado',
      dismissed: 'Descartado',
      unknown: 'Estado no disponible'
    },
    target: {
      bed: 'Todo el bancal',
      crop: 'Un cultivo',
      plant: 'Una planta',
      plants: 'Varias plantas',
      unknown: 'No disponible'
    },
    group: {
      overdue: 'Vencidos',
      today: 'Hoy',
      tomorrow: 'Mañana'
    },
    filters: {
      region: 'Filtros de la agenda',
      status: 'Estado',
      type: 'Tipo de tarea',
      typeGroup: 'Tipo',
      all: 'Todos',
      statusOptions: {
        pending: 'Pendientes',
        completed: 'Completados',
        dismissed: 'Descartados',
        all: 'Todos'
      },
      bedOption: '{bed} · {location}',
      clear: 'Quitar filtros'
    },
    card: {
      bedUnavailable: 'Bancal no disponible',
      cropUnavailable: 'Cultivo no disponible',
      plantUnavailable: 'Planta no disponible',
      namesLoading: 'Cargando…',
      plantCountOne: '1 planta',
      plantCount: '{count} plantas',
      namesAndMore: '{names} y {count} más',
      sownAt: 'sembrado el {date}',
      overdue: 'Vencido',
      completedOn: 'Completado el {date}',
      dismissedOn: 'Descartado el {date}',
      reason: 'Motivo: {reason}',
      reopenHint: 'Para cambiar el día, el tipo o las notas, primero reábrelo.',
      author: {
        created: 'Creado por {name}',
        completed: 'Completado por {name}',
        dismissed: 'Descartado por {name}'
      }
    },
    actions: {
      group: 'Acciones de {type} del {date}',
      edit: 'Editar',
      editLabel: 'Editar {type} del {date}',
      complete: 'Completar',
      completeLabel: 'Completar {type} del {date}',
      dismiss: 'Descartar',
      dismissLabel: 'Descartar {type} del {date}',
      reopen: 'Reabrir',
      reopenLabel: 'Reabrir {type} del {date}',
      delete: 'Borrar',
      deleteLabel: 'Borrar {type} del {date}'
    },
    dismiss: {
      title: '¿Descartar este recordatorio?',
      reason: 'Motivo (opcional)',
      error: 'Escribe 200 caracteres como máximo.',
      cancel: 'Cancelar',
      confirm: 'Descartar'
    },
    delete: {
      title: '¿Borrar este recordatorio?',
      warning: 'No se puede deshacer.',
      cancel: 'Cancelar',
      confirm: 'Borrar'
    },
    form: {
      createTitle: 'Nuevo recordatorio',
      editTitle: 'Editar recordatorio',
      scope: '¿Para qué es?',
      target: 'Para',
      bed: 'Bancal',
      crop: 'Cultivo',
      plant: 'Planta',
      plants: 'Plantas',
      plantOption: 'Planta {number} · sembrada el {date}',
      plantHint:
        'Las plantas van en orden de siembra y de arriba abajo en el plano. Para elegir una concreta, también puedes seleccionarla en el plano.',
      skippedOne:
        'No incluye 1 planta seleccionada: está sin guardar o ya no está viva.',
      skippedMany:
        'No incluye {count} plantas seleccionadas: están sin guardar o ya no están vivas.',
      type: 'Tipo de tarea',
      day: 'Día',
      notes: 'Notas (opcional)',
      choose: 'Elige una opción',
      noLivingCrops: 'Este bancal no tiene cultivos vivos.',
      planForBed: 'Planificar para todo el bancal',
      typeLockedSystem: 'La app creó esta tarea, así que su tipo no cambia.',
      typeLockedAnomaly:
        'Está enlazada a una plaga o enfermedad, así que su tipo no cambia.',
      errors: {
        bedId: 'Elige un bancal.',
        cropKey: 'Elige un cultivo.',
        plantInstanceId: 'Elige una planta.',
        type: 'Elige el tipo de tarea.',
        scheduledDate: 'Elige un día.',
        invalidDate: 'El día debe tener formato AAAA-MM-DD.',
        notesTooLong: 'Escribe 1000 caracteres como máximo.',
        cropInOtherBed:
          'Alguna de las plantas elegidas ya no está en este bancal.',
        plantInOtherBed: 'Esta planta ya no está en este bancal.',
        cropNotAlive: 'Alguna de las plantas elegidas ya se cosechó o murió.',
        plantNotAlive: 'Esta planta ya se cosechó o murió.'
      }
    },
    toast: {
      created: 'Recordatorio creado.',
      saved: 'Cambios guardados.',
      completed: 'Recordatorio completado.',
      dismissed: 'Recordatorio descartado.',
      reopened: 'Recordatorio reabierto.',
      deleted: 'Recordatorio borrado.',
      saveError: 'No hemos podido guardar el recordatorio.',
      actionError: 'No hemos podido actualizar el recordatorio.'
    },
    errors: {
      updateForbidden:
        'No puedes cambiar este recordatorio: alguna de sus plantas está en un huerto que no se comparte contigo.',
      deleteForbidden:
        'No puedes borrar este recordatorio: lo creó otra persona o alguna de sus plantas está en un huerto que no se comparte contigo.',
      typeLocked:
        'No puedes cambiar el tipo: lo creó la app o está enlazado a una plaga o enfermedad.',
      notFound: 'Este recordatorio ya no existe.',
      conflictVersion:
        'Este recordatorio cambió mientras tanto. Ya ves la versión actual: revísala y vuelve a intentarlo.',
      gardenMissing:
        'El bancal o alguna de las plantas elegidas ya no están disponibles. Hemos actualizado la lista.'
    },
    empty: {
      general: {
        title: 'No tienes tareas pendientes.',
        text: 'Usa la agenda para apuntar cuándo regar, abonar o podar.'
      },
      noBeds: {
        title: 'Para crear recordatorios necesitas al menos un bancal.',
        action: 'Ir a mis localizaciones'
      },
      filtered: {
        title: 'No hay recordatorios con estos filtros.'
      },
      bed: {
        title: 'No hay recordatorios en este bancal.'
      },
      gardenFilter: {
        title: 'Ningún recordatorio en los huertos elegidos.',
        seeAll: 'Ver todos los huertos'
      }
    },
    system: {
      badge: 'Creado por la app',
      defaultPest: 'una plaga o enfermedad',
      notInCatalog: '(ya no está en el catálogo)',
      cause: {
        emergenceWindow: 'Lo sugiere la app porque empieza la época de {pest}.',
        weatherRisk: 'Lo sugiere la app porque el tiempo favorece {pest}.',
        anomalyRiskUnknown:
          'Lo sugiere la app por {pest}. Detalle no disponible.',
        followUp: 'Lo sugiere la app para seguir una tarea anterior.',
        unknown: 'Lo sugiere la app. Motivo no disponible.'
      },
      deferral: {
        rain: 'Movido por lluvia desde el {date}.',
        unknown: 'Movido por la app desde el {date}. Motivo no disponible.'
      },
      resolution: {
        actionLogged: 'Lo cerró la app: ya registraste esta tarea.',
        anomalyRecovered: 'Lo cerró la app: el cultivo se ha recuperado.',
        instanceRemoved: 'Lo cerró la app: el cultivo se retiró.',
        bedRemoved: 'Lo cerró la app: el bancal se retiró.',
        bedEmptied: 'Lo cerró la app: el bancal se quedó vacío.',
        riskSubsided: 'Lo cerró la app: ya pasaron las condiciones favorables.',
        unknown: 'Lo cerró la app. Motivo no disponible.'
      }
    },
    loadMore: {
      action: 'Cargar más recordatorios',
      added: 'Se han añadido {count} recordatorios.'
    },
    lookup: {
      error: 'No hemos podido cargar tus bancales y cultivos.'
    }
  }
} as const;

registerMessages(remindersMessages);

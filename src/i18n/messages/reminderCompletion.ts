import { registerMessages } from '../core/registry';

export const reminderCompletionMessages = {
  reminderCompletion: {
    alreadyLogged: 'Ya está anotado',
    alreadyLoggedLabel: 'Cerrar sin anotar {type} del {date}',
    alreadyLoggedHint: 'Cierra el recordatorio sin anotar nada en el cuaderno.',
    undo: 'Deshacer',
    addDetails: 'Añadir detalles',
    correct: 'Corregir',
    correctLabel: 'Corregir {type} del {date}',
    correctHint: 'Cambia lo que se anotó en el cuaderno al completarlo.',
    toast: {
      recorded: 'Hecho. Está anotado en el cuaderno.',
      recordedNext:
        'Hecho. Está anotado en el cuaderno. Próximo riego: {date}.',
      corrected: 'Corregido en el cuaderno.',
      correctedNext: 'Corregido en el cuaderno. Próximo riego: {date}.',
      nothingToCorrect:
        'Al completarlo no se anotó nada desde aquí, así que no hay nada que corregir.',
      closed: 'Recordatorio cerrado, sin anotar nada.',
      undone: 'Recordatorio reabierto. La labor ya no está en el cuaderno.',
      completedByOther: '{name} ya lo había completado.',
      completedBefore: 'Este recordatorio ya estaba completado.',
      dismissedBefore: 'Este recordatorio ya estaba descartado.'
    },
    errors: {
      undoForbidden:
        'No puedes reabrirlo: solo pueden quien lo completó y el dueño del huerto.',
      correctForbidden:
        'No puedes corregirlo: solo pueden quien lo completó y el dueño del huerto.',
      correctPlaceMissing:
        'No se ha corregido: el bancal ya no existe o ese día alguna planta estaba en otro huerto.',
      noLongerCorrectable:
        'Ya no se puede corregir: el recordatorio se ha reabierto o lo ha cambiado otra persona.',
      replacedMeanwhile:
        'Esta labor ha cambiado mientras la corregías. Si guardas ahora, tus datos sustituyen a los nuevos.',
      placeMissing:
        'No se ha anotado: el bancal ya no existe o ese día alguna planta estaba en otro huerto. Puedes cerrarlo con «Ya está anotado».',
      changedMeanwhile:
        'No se ha guardado porque hubo otro cambio a la vez. Vuelve a intentarlo.',
      notSaved: 'No se ha guardado nada. Vuelve a intentarlo.',
      unconfirmed:
        'No sabemos si se ha guardado. Revisa tu conexión y mira la agenda antes de repetirlo.'
    },
    form: {
      title: 'Completar: {type}',
      submit: 'Completar y anotar',
      correctTitle: 'Corregir: {type}',
      correctSubmit: 'Guardar cambios',
      against: 'Contra: {name}',
      species: '¿Qué has cosechado?',
      kilos: 'Kilos de {name} (opcional)',
      closesAll:
        'El recordatorio se cierra también para las plantas que no marques.',
      noSpecies:
        'No encontramos las plantas de este recordatorio. Puedes cerrarlo con «Ya está anotado».',
      noSpeciesThatDay:
        'Ese día aún no había plantas de este recordatorio en el bancal. Elige otro día.',
      speciesLoading: 'Buscando las plantas de este recordatorio…',
      speciesError: 'No se han podido cargar las plantas.',
      errors: {
        species: 'Marca al menos una planta.',
        refusedSpecies:
          'Esta planta ya no está en el recordatorio o en el catálogo.',
        refusedDay:
          'Elige otro día: ese no vale, o las plantas no estaban todas en el mismo bancal.'
      }
    },
    plan: {
      title: 'Completar: {type}',
      text: 'Si lo haces en el plano, se anota en el cuaderno. El recordatorio sigue pendiente hasta que lo cierres.',
      onPlan: 'Hacerlo en el plano',
      done: 'Ya está hecho'
    },
    undoWarning: {
      title: '¿Reabrir este recordatorio?',
      text: 'Se borra del cuaderno la labor que se anotó al completarlo, con sus cantidades y notas. No se puede recuperar.',
      cancel: 'Cancelar',
      confirm: 'Reabrir y borrar'
    }
  }
} as const;

registerMessages(reminderCompletionMessages);

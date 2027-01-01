import { registerMessages } from '../core/registry';

export const layoutSavingMessages = {
  layoutSaving: {
    in_progress: 'Guardando… Puedes mirar el plano, pero no cambiarlo',
    slow: 'Está tardando por la conexión. No cierres la página',
    saved_outdated: 'Guardado, pero no hemos podido actualizar el plano',
    pending_outdated:
      'No hemos podido actualizar el plano. Tus cambios siguen aquí',
    outdated: 'No hemos podido actualizar el plano',
    retry: 'Reintentar',
    changed_elsewhere: 'La disposición cambió en otro sitio.',
    plants_changed_elsewhere:
      'Alguna planta cambió en otro sitio y tu cambio en ella no se ha guardado.',
    partly_saved:
      'Se ha guardado una parte. Quedan {count} cambios sin guardar',
    partly_saved_one: 'Se ha guardado una parte. Queda 1 cambio sin guardar',
    leave: {
      title: '¿Salir sin esperar?',
      message:
        'El plano aún se está guardando. Si sales y falla, perderás los cambios',
      wait: 'Esperar',
      leave: 'Salir ahora'
    },
    updated: 'Plano actualizado'
  }
};

registerMessages(layoutSavingMessages);

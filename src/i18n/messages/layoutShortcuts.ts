import { registerMessages } from '../core/registry';

export const layoutShortcutsMessages = {
  layout_shortcuts: {
    gestures:
      'Para mover el plano, desliza dos dedos en el touchpad o gira la rueda; con Mayús, va a los lados. Para acercar o alejar, pellizca o gira la rueda con Ctrl o Comando.',
    groups: {
      plan: 'Todo el plano',
      read: 'Ver',
      position: 'Bancales',
      positionBed: 'Bancales, con un bancal seleccionado',
      positionGreenhouse: 'Bancales, con un invernadero seleccionado',
      positionFocus: 'Bancales, con el foco en un elemento',
      plants: 'Cultivos',
      select: 'Seleccionar',
      brush: 'Brocha'
    },
    keys: {
      mod: 'Ctrl',
      command: '⌘',
      command_spoken: 'Comando',
      shift: 'Mayús',
      minus: '−',
      delete: 'Supr',
      escape: 'Esc',
      arrows: 'Flechas'
    },
    actions: {
      read_mode: 'Modo Ver',
      position_mode: 'Modo Bancales',
      plants_mode: 'Modo Cultivos',
      zoom_in: 'Acercar',
      zoom_out: 'Alejar',
      fit: 'Encajar en la vista',
      layers: 'Capas',
      fullscreen: 'Pantalla completa',
      add: 'Añadir, en Ver y en Bancales',
      export_pdf: 'Exportar a PDF',
      grid_snap: 'Ajustar a la rejilla',
      neighbor_snap: 'Alinear con los bancales vecinos',
      save: 'Guardar',
      undo: 'Deshacer',
      redo: 'Rehacer',
      escape: 'Cancelar o limpiar, paso a paso',
      anomalies: 'Ver plagas y enfermedades',
      rotate: 'Rotar 90 grados',
      unplace_bed: 'Devolver a sin colocar',
      edit: 'Editar',
      duplicate_bed: 'Duplicar bancal',
      delete: 'Eliminar',
      turn_greenhouse: 'Girar 90 grados',
      unplace_greenhouse: 'Sacar del plano',
      delete_greenhouse: 'Borrar',
      move_focused_bed: 'Mover el bancal',
      turn_back: 'Girar 1 grado a la izquierda',
      turn_forward: 'Girar 1 grado a la derecha',
      turn_focused_greenhouse: 'Girar 90 grados el invernadero',
      select_tool: 'Seleccionar',
      brush_tool: 'Brocha con el último patrón',
      create_reminder: 'Crear recordatorio',
      transplant: 'Trasplantar',
      retire: 'Retirar del bancal',
      duplicate_crops: 'Duplicar',
      individual_brush: 'Brocha con el patrón individual',
      individual_pattern: 'Patrón individual',
      single_row_pattern: 'Hilera simple',
      double_row_pattern: 'Doble hilera',
      staggered_pattern: 'Tresbolillo'
    }
  }
} as const;

registerMessages(layoutShortcutsMessages);

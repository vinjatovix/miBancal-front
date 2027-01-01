import { registerMessages } from '../core/registry';

export const touchPlanMessages = {
  touchPlan: {
    bar: {
      label: 'Acciones del plano',
      catalog: 'Catálogo',
      unplaced_crops: 'Sin sitio',
      unplaced_items: 'Sin colocar',
      save: 'Guardar',
      save_count: 'Guardar {count}'
    },
    selection: {
      more: 'Más',
      details: 'Ver datos',
      rotate: 'Rotar',
      edit: 'Editar',
      retire: 'Retirar'
    },
    more: {
      trigger: 'Más opciones del plano',
      label: 'Opciones del plano',
      fit: 'Ver todo'
    },
    help: {
      trigger: 'Qué significa cada icono',
      title: 'Qué significa cada icono',
      modes: 'Modos',
      patterns: 'Brochas',
      others: 'Otros botones',
      view: 'Mirar el plano y sus datos, sin cambiar nada.',
      position: 'Colocar, mover, girar y editar bancales e invernaderos.',
      plants: 'Sembrar y trabajar con los cultivos.',
      individual: 'Un cultivo en cada toque.',
      single_row: 'Arrastra el dedo y sale una fila.',
      double_row: 'Arrastra el dedo y salen dos filas paralelas.',
      staggered:
        'Arrastra el dedo y salen dos filas alternadas, que aprovechan mejor el sitio.',
      add: 'Crear un bancal, un semillero, una maceta o un invernadero.',
      undo: 'Quita el último cambio sin guardar.',
      fullscreen: 'El plano ocupa toda la pantalla.',
      more: 'Acercar, capas, exportar a PDF y otras opciones.'
    },
    sowing: {
      sheet: 'Datos de la siembra',
      change_plant: 'Elegir otra',
      start: 'Toca el bancal donde va: {plant}',
      start_in: 'Coloca {plant} en {bed}',
      start_row: 'Arrastra el dedo por {bed}: {plant}',
      placed: '{plant}: {count} colocados',
      placed_one: '{plant}: 1 colocado'
    },
    placing: {
      label: 'Colocar cultivos',
      start: 'Colocar {count} en {bed}',
      start_empty: 'Marca algún cultivo',
      pending: '{count} cultivos en {bed}',
      pending_one: '1 cultivo en {bed}',
      missing: 'Faltan {count} en {bed}',
      missing_one: 'Falta 1 en {bed}',
      cancel: 'Cancelar',
      done: 'Listo',
      lost: 'Los cultivos que ibas a colocar cambiaron en otro sitio. Revisa el plano.'
    }
  }
} as const;

registerMessages(touchPlanMessages);

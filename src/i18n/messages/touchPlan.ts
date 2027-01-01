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
    sowing: {
      sheet: 'Datos de la siembra',
      change_plant: 'Elegir otra',
      start: 'Coloca {plant}',
      start_in: 'Coloca {plant} en {bed}',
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

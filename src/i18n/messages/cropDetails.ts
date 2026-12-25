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
    error: 'No se han podido cargar los datos del cultivo.',
    apply: 'Aplicar',
    unapplied: {
      title: '¿Aplicar los datos del cultivo?',
      message: 'Has cambiado datos que aún no están en el plano.',
      apply: 'Aplicar',
      discard: 'Descartar'
    },
    limit: {
      sown_transplant:
        '{name}: la siembra no puede ser posterior al primer trasplante, del {day}',
      sown_planted:
        '{name}: la siembra no puede ser posterior al día en que se plantó, el {day}',
      sown_germinated:
        '{name}: la siembra no puede ser posterior al día en que brotó, el {day}'
    },
    sowingDay: {
      label: 'Día de siembra',
      planned: 'Siembra prevista para el {day}',
      required: 'Elige el día de siembra'
    },
    lost: {
      message:
        'Se ha descartado tu corrección porque el dato cambió en otro sitio. {items}',
      item: '{name}: {field}'
    },
    rejected: {
      sownAt:
        'El servidor no acepta el día de siembra de {name}. Corrígelo y vuelve a guardar.'
    }
  }
} as const;

registerMessages(cropDetailsMessages);

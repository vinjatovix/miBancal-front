import { registerMessages } from '../core/registry';

export const shareRecordMessages = {
  shareRecord: {
    label: 'Compartir',
    aria_label: 'Compartir {name}',
    text: '{name} en MiBancal',
    copied: 'Enlace copiado.',
    copy_failed: 'No se ha podido copiar el enlace. Cópialo de aquí: {url}'
  }
} as const;

registerMessages(shareRecordMessages);

import { registerMessages } from '../core/registry';

export const legalChangeMessages = {
  legal_change: {
    label: 'Cambios en los textos legales',
    changed: 'Hemos cambiado la {privacy} y los {terms}.',
    dates:
      'Los términos nuevos están vigentes desde el 28 de diciembre de 2026. Si ya tenías cuenta, se te aplican desde el 12 de enero de 2027.',
    policy_link:
      'La {privacy} explica ahora qué ven las personas que editan tus ubicaciones y qué pasa con lo que haces en las suyas.',
    policy:
      'La política dice ahora qué ven las personas que editan tus ubicaciones y qué pasa con lo que haces en las suyas.',
    close: 'Cerrar aviso'
  }
} as const;

registerMessages(legalChangeMessages);

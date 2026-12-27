import { registerMessages } from '../core/registry';

export const consentMessages = {
  consent: {
    links: {
      terms: 'Términos de Uso',
      privacy: 'Política de Privacidad'
    },
    acceptance: {
      label:
        'Declaro que tengo al menos 14 años, acepto los {terms} y he leído la {privacy}',
      required: 'Debes marcar esta casilla para crear la cuenta.',
      submit_hint:
        'Para crear la cuenta, marca la casilla de aceptación de las condiciones.'
    },
    sso: {
      group_label: 'Continuar con Google o GitHub',
      legend:
        'Al continuar con Google o GitHub, declaras tener al menos 14 años, aceptas los {terms} y confirmas haber leído la {privacy}'
    },
    privacy_notice: {
      title: 'Información básica sobre protección de datos',
      controller_label: 'Responsable',
      controller_value: '{owner}, titular de mibancal.',
      purpose_label: 'Finalidad',
      purpose_value: 'Gestionar tu cuenta y prestarte el servicio.',
      legal_basis_label: 'Legitimación',
      legal_basis_value: 'Ejecución de las condiciones de uso.',
      recipients_label: 'Destinatarios',
      recipients_value:
        'Proveedores que alojan el servicio en la UE y envían los emails desde EE. UU., con garantías adecuadas. Los mensajes que nos envías llegan a Gmail, y Google los trata por su cuenta. Puede hacerlo fuera de la UE. No cedemos datos a nadie más, salvo que una ley nos obligue.',
      rights_label: 'Derechos',
      rights_value:
        'Acceso, rectificación, supresión y demás derechos en {email}.',
      more_info_label: 'Más información'
    }
  }
} as const;

registerMessages(consentMessages);

import { describe, expect, it } from 'vitest';

import { t } from '../../src/i18n/core/t';
import '../../src/i18n/messages/settings';

describe('legal and consent dictionary keys', () => {
  it.each([
    ['legal.nav.group', 'Legal'],
    ['legal.nav.links_label', 'Documentos legales'],
    ['legal.nav.notice', 'Aviso legal'],
    ['legal.nav.privacy', 'Política de privacidad'],
    ['legal.nav.terms', 'Términos de uso'],
    ['legal.new_tab', '(se abre en una pestaña nueva)'],
    ['legal.page_title', '{document} · MiBancal'],
    ['legal.table_region', 'Tabla del documento'],
    ['settings.legal_section', 'Información legal'],
    [
      'settings.legal_description',
      'Condiciones del servicio y tratamiento de tus datos.'
    ],
    ['consent.links.terms', 'Términos de Uso'],
    ['consent.links.privacy', 'Política de Privacidad'],
    [
      'consent.acceptance.label',
      'Declaro que tengo al menos 14 años, acepto los {terms} y he leído la {privacy}'
    ],
    [
      'consent.acceptance.required',
      'Debes marcar esta casilla para crear la cuenta.'
    ],
    [
      'consent.acceptance.submit_hint',
      'Para crear la cuenta, marca la casilla de aceptación de las condiciones.'
    ],
    ['consent.sso.group_label', 'Continuar con Google o GitHub'],
    [
      'consent.sso.legend',
      'Al continuar con Google o GitHub, declaras tener al menos 14 años, aceptas los {terms} y confirmas haber leído la {privacy}'
    ],
    [
      'consent.privacy_notice.title',
      'Información básica sobre protección de datos'
    ],
    ['consent.privacy_notice.controller_label', 'Responsable'],
    [
      'consent.privacy_notice.controller_value',
      '{owner}, titular de mibancal.'
    ],
    ['consent.privacy_notice.purpose_label', 'Finalidad'],
    [
      'consent.privacy_notice.purpose_value',
      'Gestionar tu cuenta y prestarte el servicio.'
    ],
    ['consent.privacy_notice.legal_basis_label', 'Legitimación'],
    [
      'consent.privacy_notice.legal_basis_value',
      'Ejecución de las condiciones de uso.'
    ],
    ['consent.privacy_notice.recipients_label', 'Destinatarios'],
    [
      'consent.privacy_notice.recipients_value',
      'Proveedores que alojan el servicio en la UE y envían los emails desde EE. UU., con garantías adecuadas. Los mensajes que nos envías llegan a Gmail, y Google los trata por su cuenta. Puede hacerlo fuera de la UE. No cedemos datos a nadie más, salvo que una ley nos obligue.'
    ],
    ['consent.privacy_notice.rights_label', 'Derechos'],
    [
      'consent.privacy_notice.rights_value',
      'Acceso, rectificación, supresión y demás derechos en {email}.'
    ],
    ['consent.privacy_notice.more_info_label', 'Más información']
  ] as const)('translates %s to exact expected copy', (key, expected) => {
    const result = t(key);

    expect(result).toBe(expected);
  });
});

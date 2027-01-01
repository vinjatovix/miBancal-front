import { registerMessages } from '../core/registry';

export const settingsMessages = {
  settings: {
    title: 'Configuración de la cuenta',
    profile_section: 'Perfil',
    profile_username: 'Nombre de usuario',
    profile_email: 'Correo electrónico',
    security_section: 'Seguridad',
    old_password: 'Contraseña actual',
    new_password: 'Nueva contraseña',
    repeat_new_password: 'Confirmar nueva contraseña',
    change_password_submit: 'Cambiar contraseña',
    change_password_notice:
      'Al cambiarla se cierran tus demás sesiones. La de este dispositivo sigue abierta.',
    change_password_loading: 'Cambiando contraseña…',
    success_message: 'Contraseña cambiada. Hemos cerrado tus demás sesiones.',
    password_not_changed:
      'Tu contraseña no ha cambiado. Tu cuenta se estaba actualizando a la vez. Inténtalo de nuevo.',
    invalid_current_password: 'La contraseña actual no es válida',
    password_must_be_different:
      'La nueva contraseña debe ser diferente de la anterior',
    sign_out_all: {
      description:
        'Cierra todas tus sesiones a la vez, también la de este dispositivo. Úsalo si pierdes un móvil o si olvidaste salir en otro equipo.',
      action: 'Cerrar sesión en todos los dispositivos',
      loading: 'Cerrando sesiones…',
      success: 'Hemos cerrado todas tus sesiones.',
      nothing_closed:
        'No se ha cerrado ninguna sesión. Tu cuenta se estaba actualizando a la vez. Inténtalo de nuevo.',
      unconfirmed:
        'No sabemos si tus sesiones se han cerrado. Revisa tu conexión y prueba otra vez.',
      rejected:
        'Tu sesión ya no valía y la hemos cerrado aquí. Las demás pueden seguir abiertas. Para cerrarlas, vuelve a entrar y repite la acción.'
    },
    locations_section: 'Ubicaciones',
    locations_description: 'Gestiona los lugares geográficos de tu huerto.',
    locations_link: 'Gestionar mis ubicaciones',
    legal_section: 'Información legal',
    legal_description: 'Condiciones del servicio y tratamiento de tus datos.',
    data_export: {
      section: 'Tus datos',
      description:
        'Descarga una copia de tus datos: tu cuenta, tus huertos, bancales, invernaderos, cultivos, lotes de semilla, recordatorios y cuaderno de cultivo, y las plantas que guardas o te gustan. Incluye también los huertos, bancales, invernaderos y lotes que borraste, y los cultivos que retiraste. Lleva además las labores que anotaste y los recordatorios que creaste en huertos de otras personas.',
      sharing:
        'También lleva tus invitaciones y la lista de personas que pueden editar tus ubicaciones.',
      excluded:
        'La copia no incluye tu contraseña ni tu identificador de Google o GitHub. Tampoco tus sesiones, cuándo hiciste tus últimas invitaciones, los registros técnicos ni los avisos internos. Es un archivo JSON que puedes abrir o llevar a otro servicio.',
      action: 'Descargar mis datos',
      preparing: 'Preparando tu copia…',
      preparing_status: 'Preparando la copia de tus datos…',
      success: 'Tu copia se está descargando.',
      error: 'No hemos podido preparar tu copia. Inténtalo de nuevo.'
    },
    delete_account: {
      section: 'Borrar cuenta',
      description:
        'Pide que borremos tu cuenta y todos tus datos: huertos, bancales, cultivos, recordatorios y favoritos. No se puede deshacer.',
      session_notice:
        'Todas tus sesiones se cierran al momento y no podrás volver a entrar. La cuenta y los datos se borran unas dos horas después.',
      action: 'Borrar mi cuenta',
      modal_title: '¿Confirmas que deseas borrar tu cuenta?',
      modal_warning:
        'Se cerrarán todas tus sesiones al momento. Tu cuenta y tus datos se borrarán unas dos horas después. No se puede deshacer.',
      export_notice:
        'Si quieres una copia de tus datos, descárgala ahora. Después de borrar la cuenta ya no podrás.',
      confirm_instruction:
        'Para confirmar, escribe la palabra ELIMINAR a continuación:',
      confirm_input_label: 'Escribe ELIMINAR para confirmar',
      confirm_input_placeholder: 'ELIMINAR',
      confirm_button: 'Borrar cuenta definitivamente',
      confirm_loading: 'Borrando cuenta…',
      cancel_button: 'Cancelar',
      unconfirmed:
        'No sabemos si tu petición ha llegado. Revisa tu conexión y prueba otra vez.',
      not_registered:
        'El borrado no se ha registrado. Tu cuenta sigue abierta. Inténtalo de nuevo.',
      probably_registered:
        'Tu sesión se ha cerrado. Lo más probable es que ya tengamos tu petición de borrar la cuenta. Para saberlo, prueba a entrar: si no puedes, la tenemos.',
      maybe_registered:
        'Pediste borrar tu cuenta y no sabemos si la petición nos llegó. Para saberlo, prueba a entrar: si no puedes, la tenemos.',
      success_toast:
        'Hemos recibido tu petición y hemos cerrado todas tus sesiones. Tu cuenta y tus datos se borrarán en unas dos horas.'
    }
  }
} as const;

registerMessages(settingsMessages);

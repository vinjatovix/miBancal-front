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
    success_message: 'Contraseña actualizada correctamente',
    invalid_current_password: 'La contraseña actual no es válida',
    password_must_be_different:
      'La nueva contraseña debe ser diferente de la anterior',
    locations_section: 'Ubicaciones',
    locations_description: 'Gestiona los lugares geográficos de tu huerto.',
    locations_link: 'Gestionar mis ubicaciones',
    legal_section: 'Información legal',
    legal_description: 'Condiciones del servicio y tratamiento de tus datos.',
    data_export: {
      section: 'Tus datos',
      description:
        'Descarga una copia de todo lo que guardamos sobre ti: tu cuenta, tus huertos, bancales, invernaderos, cultivos, lotes de semilla, recordatorios y cuaderno de cultivo, y las plantas que guardas o te gustan. Incluye lo que borraste o terminaste.',
      excluded:
        'La copia no incluye tu contraseña ni otros datos secretos. Es un archivo JSON que puedes abrir o llevar a otro servicio.',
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
        'Tus sesiones activas dejarán de funcionar en un máximo de dos horas. A partir de ese momento, no podrás volver a entrar.',
      action: 'Borrar mi cuenta',
      modal_title: '¿Confirmas que deseas borrar tu cuenta?',
      modal_warning:
        'Borraremos tu cuenta y todos tus datos. No podrás recuperarlos ni volver a entrar.',
      export_notice:
        'Si quieres una copia de tus datos, descárgala ahora. Después de borrar la cuenta ya no podrás.',
      confirm_instruction:
        'Para confirmar, escribe la palabra ELIMINAR a continuación:',
      confirm_input_label: 'Escribe ELIMINAR para confirmar',
      confirm_input_placeholder: 'ELIMINAR',
      confirm_button: 'Borrar cuenta definitivamente',
      confirm_loading: 'Borrando cuenta…',
      cancel_button: 'Cancelar',
      error_message:
        'No se ha podido procesar la solicitud de borrado. Por favor, inténtalo de nuevo.',
      success_toast:
        'Tu solicitud de borrado ha sido registrada. Las sesiones activas expirarán en un máximo de dos horas y tus datos se eliminarán de forma permanente.'
    }
  }
} as const;

registerMessages(settingsMessages);

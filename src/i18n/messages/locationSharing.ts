import { registerMessages } from '../core/registry';

export const locationSharingMessages = {
  locationSharing: {
    invitations: {
      title: 'Invitaciones',
      intro: 'Aquí ves las ubicaciones que otras personas comparten contigo.',
      loading: 'Cargando tus invitaciones...',
      list_label: 'Invitaciones por responder',
      empty_title: 'No tienes invitaciones por responder',
      empty_description:
        'Una invitación llega a la cuenta del correo invitado y dura 7 días. Si esperabas una, mira si has entrado con otra cuenta.',
      back: 'Ir a mis ubicaciones',
      invited_by: '{name} te invita a cuidar esta ubicación.',
      expires: 'Puedes responder hasta el {day}.',
      accept: 'Aceptar',
      accept_label: 'Aceptar la invitación a {name}',
      decline: 'Rechazar',
      decline_label: 'Rechazar la invitación a {name}',
      accepted: 'Ya puedes editar «{name}».',
      open_location: 'Ver «{name}»',
      declined: 'Has rechazado la invitación.',
      decline_title: '¿Rechazar la invitación?',
      decline_prompt:
        'No podrás editar «{name}». Para entrar más adelante, tendrán que invitarte otra vez.',
      declining: 'Rechazando...'
    },
    page: {
      title: 'Invitar a {name}',
      intro:
        'Las personas que invites podrán cambiar el plano, los bancales y los cultivos. Solo tú puedes borrar la ubicación y decidir quién entra.',
      loading: 'Cargando la ubicación...',
      back: 'Volver a mis ubicaciones',
      owner_only_title: 'Solo puede invitar quien creó la ubicación',
      owner_only_message:
        'Puedes cambiar esta ubicación, pero no invitar a nadie.',
      gone_title: 'No encontramos esta ubicación',
      gone_message:
        'Puede que ya no exista o que te hayan quitado el acceso. Mira en tu lista de ubicaciones.'
    },
    invite: {
      title: 'Invitar',
      email: 'Correo de la persona',
      hint: 'La invitación dura 7 días. Pueden editar 10 personas como máximo.',
      submit: 'Invitar',
      submitting: 'Invitando...',
      notice:
        'Hemos guardado la invitación para {email}. Solo llega si ese correo tiene una cuenta activa. Si aún no la tiene, pídele que la cree y vuelve a invitarle.',
      email_required: 'Escribe un correo.',
      email_invalid: 'Escribe un correo válido.'
    },
    emails: {
      title: 'Correos invitados',
      loading: 'Cargando los correos invitados...',
      empty: 'No hay correos invitados.',
      expires: 'Caduca el {day}',
      withdraw: 'Retirar',
      withdraw_label: 'Retirar la invitación de {email}',
      withdraw_title: '¿Retirar la invitación?',
      withdraw_prompt: '{email} ya no podrá usar esta invitación.',
      withdrawing: 'Retirando...',
      withdrawn: 'Invitación retirada.'
    },
    editors: {
      title: 'Personas que pueden editar',
      loading: 'Cargando las personas...',
      empty: 'Todavía no puede editar nadie más.',
      since: 'Desde el {day}',
      revoke: 'Quitar acceso',
      revoke_label: 'Quitar el acceso a {name}',
      revoke_title: '¿Quitar el acceso?',
      revoke_prompt:
        '{name} ya no podrá ver ni cambiar esta ubicación. Lo que haya creado se queda en ella.',
      revoking: 'Quitando...',
      revoked: '{name} ya no puede editar esta ubicación.'
    },
    leave: {
      action: 'Salir',
      action_label: 'Salir de {name}',
      title: '¿Salir de la ubicación?',
      prompt:
        'Ya no podrás ver ni cambiar «{name}». Lo que hayas creado se queda en ella.',
      leaving: 'Saliendo...',
      done: 'Has salido de «{name}».'
    },
    failures: {
      alreadyEditor: 'Esa persona ya puede editar esta ubicación.',
      editorLimitReached:
        'Ya hay 10 personas que pueden editar. Quita a una para invitar a otra.',
      acceptLimitReached:
        'Esta ubicación ya tiene 10 personas. Tu invitación sigue aquí: pide que te hagan sitio y vuelve a aceptar.',
      concurrentModification:
        'Alguien ha cambiado los accesos a la vez que tú. Vuelve a intentarlo.',
      refusedEmail:
        'No puedes invitar a este correo. Mira que esté bien escrito y que no sea el tuyo.',
      ownerOnly: 'Solo puede hacerlo la persona que creó la ubicación.',
      gone: 'No lo encontramos. Puede que ya no exista o que hayas perdido el acceso.',
      personGone: 'Ya no estaba en la lista. La hemos actualizado.',
      invitationGone:
        'Esta invitación ya no vale. Puede que haya caducado, que la hayan retirado o que sea para otra cuenta.',
      inviteLimitReached:
        'Has llegado al límite de 10 invitaciones en 24 horas. Prueba más tarde.',
      tooManyRequests: 'Has hecho muchas peticiones. Espera un poco.',
      unknown: 'No se ha podido completar. Vuelve a intentarlo.'
    }
  }
} as const;

registerMessages(locationSharingMessages);

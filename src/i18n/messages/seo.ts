import { registerMessages } from '../core/registry.ts';

export const seoMessages = {
  seo: {
    record: {
      title: '{name} · MiBancal',
      plant: {
        sowing: 'Siembra: {months}.',
        harvest: 'Cosecha: {months}.',
        calendar:
          'Meses del hemisferio norte, con cuidados, plagas y asociaciones.',
        care: 'Cuidados, plagas y asociaciones en el huerto.'
      }
    },
    routes: {
      home: {
        title: 'MiBancal',
        description:
          'Catálogo de plantas de huerto y gestión de tus bancales: calendario de siembra, asociaciones, plagas e insumos en un solo lugar.'
      },
      plants: {
        title: 'Plantas · MiBancal',
        description:
          'Catálogo de plantas de huerto con su calendario de siembra, sus cuidados y las asociaciones que les convienen.'
      },
      families: {
        title: 'Familias · MiBancal',
        description:
          'Familias botánicas de las plantas del huerto y las especies que agrupa cada una para planificar rotaciones.'
      },
      anomalies: {
        title: 'Anomalías · MiBancal',
        description:
          'Plagas, enfermedades y carencias habituales del huerto, con sus síntomas y los remedios para tratarlas.'
      },
      gardenInputs: {
        title: 'Insumos · MiBancal',
        description:
          'Abonos, enmiendas y tratamientos para el huerto, con su uso recomendado y las plantas a las que ayudan.'
      },
      plantRelations: {
        title: 'Relaciones · MiBancal',
        description:
          'Asociaciones favorables y desfavorables entre plantas del huerto para decidir qué cultivar junto.'
      },
      legal: {
        title: 'Aviso legal · MiBancal',
        description:
          'Aviso legal de MiBancal con los datos del titular y las condiciones de uso del sitio.'
      },
      privacy: {
        title: 'Política de privacidad · MiBancal',
        description:
          'Cómo trata MiBancal tus datos personales, con qué fin y cómo ejercer tus derechos.'
      },
      terms: {
        title: 'Términos de uso · MiBancal',
        description:
          'Condiciones que aceptas al crear una cuenta y usar MiBancal.'
      },
      plantDetail: {
        title: 'Ficha de planta · MiBancal',
        description:
          'Ficha de una planta de huerto con su calendario de siembra, sus cuidados y sus asociaciones.'
      },
      familyDetail: {
        title: 'Ficha de familia · MiBancal',
        description:
          'Ficha de una familia botánica con las plantas del huerto que pertenecen a ella.'
      },
      anomalyDetail: {
        title: 'Ficha de anomalía · MiBancal',
        description:
          'Ficha de una plaga, enfermedad o carencia del huerto con sus síntomas y sus remedios.'
      },
      gardenInputDetail: {
        title: 'Ficha de insumo · MiBancal',
        description:
          'Ficha de un insumo de huerto con su uso recomendado y las plantas a las que ayuda.'
      },
      plantCreate: {
        title: 'Nueva planta · MiBancal',
        description: 'Formulario para añadir una planta al catálogo.'
      },
      familyCreate: {
        title: 'Nueva familia · MiBancal',
        description: 'Formulario para añadir una familia botánica al catálogo.'
      },
      anomalyCreate: {
        title: 'Nueva anomalía · MiBancal',
        description: 'Formulario para añadir una anomalía al catálogo.'
      },
      gardenInputCreate: {
        title: 'Nuevo insumo · MiBancal',
        description: 'Formulario para añadir un insumo al catálogo.'
      },
      login: {
        title: 'Iniciar sesión · MiBancal',
        description: 'Accede a tu cuenta de MiBancal para gestionar tu huerto.'
      },
      register: {
        title: 'Crear cuenta · MiBancal',
        description:
          'Crea una cuenta gratuita en MiBancal para organizar tus bancales.'
      },
      activate: {
        title: 'Activación de cuenta · MiBancal',
        description:
          'Activa tu cuenta de MiBancal con el enlace que te hemos enviado.'
      },
      forgotPassword: {
        title: 'Restablecer contraseña · MiBancal',
        description:
          'Pide un enlace para restablecer la contraseña de tu cuenta de MiBancal.'
      },
      resetPassword: {
        title: 'Nueva contraseña · MiBancal',
        description: 'Elige una contraseña nueva para tu cuenta de MiBancal.'
      },
      githubCallback: {
        title: 'Acceso con GitHub · MiBancal',
        description: 'Estamos completando tu acceso a MiBancal con GitHub.'
      },
      locations: {
        title: 'Localizaciones · MiBancal',
        description: 'Los lugares donde tienes tus bancales.'
      },
      locationLayout: {
        title: 'Plano del huerto · MiBancal',
        description:
          'Plano de una localización con sus bancales y lo que tienes plantado en ellos.'
      },
      locationSharing: {
        title: 'Invitar a una ubicación · MiBancal',
        description: 'Personas que pueden editar una de tus ubicaciones.'
      },
      invitations: {
        title: 'Invitaciones · MiBancal',
        description: 'Ubicaciones que otras personas comparten contigo.'
      },
      journal: {
        title: 'Diario · MiBancal',
        description: 'Lo que haces en tu huerto y lo que tienes pendiente.'
      },
      seeds: {
        title: 'Semillas · MiBancal',
        description: 'Tus lotes de semillas de siembra.'
      },
      settings: {
        title: 'Ajustes · MiBancal',
        description: 'Ajustes de tu cuenta de MiBancal.'
      },
      settingsLocations: {
        title: 'Ajustes de localizaciones · MiBancal',
        description: 'Gestiona los lugares donde tienes tus bancales.'
      },
      admin: {
        title: 'Administración · MiBancal',
        description: 'Panel de administración de MiBancal.'
      },
      offline: {
        title: 'Sin conexión · MiBancal',
        description: 'Esta página no está disponible sin conexión a internet.'
      },
      designSystem: {
        title: 'Sistema de diseño · MiBancal',
        description: 'Componentes y estilos de la interfaz de MiBancal.'
      }
    }
  }
} as const;

registerMessages(seoMessages);

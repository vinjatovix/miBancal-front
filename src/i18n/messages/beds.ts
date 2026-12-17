import { registerMessages } from '../core/registry';

export const bedsMessages = {
  bed: {
    list: {
      title: 'Mis bancales',
      subtitle: 'Organiza y revisa el espacio de tus bancales.',
      loading: 'Cargando bancales...',
      error: 'No se han podido cargar tus bancales.',
      empty_title: 'Todavía no tienes ningún bancal',
      empty_description:
        'Crea tu primer bancal para planificar la siembra a escala métrica.',
      empty_action: 'Crear mi primer bancal',
      create_action: 'Nuevo bancal',
      filter_location: 'Filtrar por ubicación',
      all_locations: 'Todas las ubicaciones'
    },
    card: {
      dimensions: '{width} × {height} × {depth} cm',
      depth_label: 'Profundidad: {depth} cm',
      no_location: 'Sin ubicación asignada',
      view_detail: 'Ver bancal {name}'
    },
    drawer: {
      title: 'Nuevo bancal',
      subtitle:
        'Introduce las dimensiones reales y asocia el bancal a tu huerto.',
      close: 'Cerrar panel de creación'
    },
    form: {
      name_label: 'Nombre del bancal',
      name_placeholder: 'Ej. Bancal Aromáticas',
      width_label: 'Ancho (cm)',
      width_placeholder: 'Ej. 120',
      height_label: 'Largo (cm)',
      height_placeholder: 'Ej. 240',
      depth_label: 'Profundidad de sustrato (cm)',
      depth_plain_label: 'Profundidad (cm)',
      depth_placeholder: 'Ej. 30',
      shape_label: 'Forma',
      shape: {
        rectangle: 'Rectangular',
        rectangle_planter: 'Rectangular (jardinera)',
        circle: 'Redonda',
        unknown: 'Otra forma'
      },
      diameter_label: 'Diámetro (cm)',
      diameter_placeholder: 'Ej. 60',
      classification_group: 'Tipo y entorno del bancal',
      type_label: 'Tipo de bancal',
      type_choice: {
        raised_bed: 'Elevado',
        in_ground: 'En suelo'
      },
      environment_label: 'Entorno',
      not_stated: 'Sin indicar',
      location_label: 'Ubicación',
      location_select_placeholder: 'Selecciona una ubicación',
      location_create_action: 'Crear nueva ubicación',
      submit: 'Crear bancal',
      submitting: 'Creando bancal...',
      cancel: 'Cancelar',
      create_error: 'No se ha podido crear. Inténtalo de nuevo.',
      profiles: {
        bed: {
          create_title: 'Nuevo bancal',
          help: 'Un bancal elevado o en el suelo para cultivar directamente. Las medidas van en centímetros.',
          name_label: 'Nombre del bancal',
          name_placeholder: 'Bancal de aromáticas',
          rectangle: {
            width_placeholder: '120',
            height_placeholder: '300',
            depth_placeholder: '30'
          },
          circle: {
            diameter_placeholder: '120',
            depth_placeholder: '30'
          }
        },
        container: {
          create_title: 'Nueva maceta o contenedor',
          help: 'Una maceta, jardinera o saco con sustrato. Indica la profundidad del sustrato, no la altura de la maceta.',
          name_label: 'Nombre de la maceta o contenedor',
          name_placeholder: 'Maceta de albahaca',
          circle: {
            diameter_placeholder: '40',
            depth_placeholder: '35'
          },
          rectangle: {
            width_placeholder: '80',
            height_placeholder: '20',
            depth_placeholder: '20'
          }
        },
        seedbed: {
          create_title: 'Nuevo semillero',
          help: 'Una bandeja de alveolos para germinar antes de trasplantar. Una bandeja estándar mide 40 × 30 × 8 cm.',
          name_label: 'Nombre del semillero',
          name_placeholder: 'Bandeja de tomates',
          rectangle: {
            width_placeholder: '40',
            height_placeholder: '30',
            depth_placeholder: '8'
          },
          circle: {
            diameter_placeholder: '30',
            depth_placeholder: '8'
          }
        }
      },
      errors: {
        name_required: 'El nombre del bancal es obligatorio.',
        name_too_long: 'El nombre no puede superar los 200 caracteres.',
        dimension_required: 'Las medidas son obligatorias.',
        dimension_invalid: 'La medida debe ser un número válido.',
        dimension_min: 'La medida debe ser mayor que 0 cm.',
        location_required: 'Debes seleccionar una ubicación para el bancal.',
        crops_outside_shape:
          'Hay cultivos que quedarían fuera de la nueva forma. Muévelos o retíralos antes de cambiarla.',
        shape_overlaps_bed:
          'La nueva forma se solaparía con otro bancal del plano. Ajusta las medidas o mueve el bancal.',
        shape_crosses_greenhouse:
          'La nueva forma cruzaría la pared de un invernadero. Ajusta las medidas o mueve el bancal.',
        environment_in_greenhouse:
          'El bancal está dentro de un invernadero, así que su entorno solo puede ser invernadero. Muévelo fuera para cambiarlo.'
      }
    },
    typeValues: {
      in_ground: 'En suelo',
      raised_bed: 'Elevado',
      container: 'Maceta o contenedor',
      seedbed: 'Semillero'
    },
    environmentValues: {
      outdoor: 'Exterior',
      greenhouse: 'Invernadero',
      indoor: 'Interior'
    },
    edit: {
      title: 'Editar bancal',
      subtitle: 'Corrige las dimensiones o el nombre de {name}.',
      close: 'Cerrar panel de edición',
      loading: 'Cargando bancal...',
      submit: 'Guardar cambios',
      submitting: 'Guardando...',
      success: 'Bancal actualizado.',
      error: 'No se ha podido actualizar el bancal.',
      conflict:
        'El bancal cambió en otro sitio. Hemos recargado los datos; revísalos antes de guardar.'
    },
    delete: {
      title: '¿Eliminar el bancal?',
      message:
        'Vas a eliminar el bancal {name}. Esta acción no se puede deshacer.',
      confirm: 'Eliminar',
      cancel: 'Cancelar',
      deleting: 'Eliminando...',
      success: 'Se ha eliminado el bancal {name}.',
      error: 'No se ha podido eliminar el bancal.'
    },
    quick_location: {
      title: 'Nueva ubicación',
      subtitle: 'Crea una zona para asociar a tu bancal.',
      name_label: 'Nombre de la ubicación',
      name_placeholder: 'Ej. Huerto Norte',
      latitude_label: 'Latitud (opcional)',
      latitude_placeholder: 'Ej. 40.4168',
      longitude_label: 'Longitud (opcional)',
      longitude_placeholder: 'Ej. -3.7038',
      submit: 'Guardar ubicación',
      submitting: 'Guardando...',
      cancel: 'Cancelar',
      close: 'Cerrar ventana de ubicación',
      error_name_required: 'El nombre de la ubicación es obligatorio.',
      error_name_too_long: 'El nombre no puede superar los 200 caracteres.',
      error_latitude_invalid: 'La latitud debe ser un número entre -90 y 90.',
      error_longitude_invalid:
        'La longitud debe ser un número entre -180 y 180.'
    },
    detail: {
      loading: 'Cargando bancal...',
      error: 'No se ha podido cargar el bancal.',
      not_found_title: 'Bancal no encontrado',
      not_found_description:
        'El bancal que buscas no existe o ha sido eliminado.',
      back_to_list: 'Volver a bancales',
      no_location_title: '{name} no tiene ubicación',
      no_location_description:
        'El plan de siembra se edita en el plano de una ubicación. Asigna una ubicación a este bancal para empezar a planificarlo.',
      assign_location: 'Asignar ubicación'
    },
    technical_header: {
      dimensions_value: '{width} cm × {height} cm'
    },
    visualizer: {
      fullscreen_enter: 'Pantalla completa',
      fullscreen_exit: 'Salir de pantalla completa',
      dimension_width: '{width} cm',
      dimension_height: '{height} cm',
      dimension_lines_label: 'Líneas de cota'
    },
    grids: {
      group_label: 'Capas de cuadrícula agronómica',
      sfg: 'Malla SFG (30 × 30 cm)',
      intermediate: 'Submódulo (15 × 15 cm)',
      decimeters: 'Decímetros (10 × 10 cm)',
      fine: 'Malla fina (5 × 5 cm)',
      sfg_hint: 'Square Foot Gardening',
      intermediate_hint: '15 cm',
      decimeters_hint: '10 cm',
      fine_hint: '5 cm'
    },
    duplicate: {
      action: 'Duplicar bancal',
      blocked_unsaved:
        'Guarda o descarta los cambios del plano antes de duplicar.',
      blocked_saving: 'Espera a que termine el guardado para duplicar.',
      blocked_shape: 'La forma de este bancal no se puede duplicar.',
      blocked_unplaced: 'Coloca el bancal en el plano para duplicarlo.',
      title: 'Duplicar «{name}»',
      copies_label: 'Número de copias',
      copies_hint: 'Entre 1 y 20 copias.',
      copies_error: 'Indica un número entero entre 1 y 20.',
      copy_crops_label: 'Copiar también sus cultivos',
      copy_crops_unavailable: 'Este bancal no tiene cultivos vivos que copiar.',
      confirm: 'Confirmar',
      cancel: 'Cancelar',
      running: 'Creando las copias…',
      retry_error:
        'No se han podido crear las copias. No se ha creado ninguna; puedes volver a intentarlo.',
      unconfirmed:
        'No se ha podido confirmar si se crearon las copias. Se ha recargado el plano para que lo revises.',
      layout_changed:
        'El plano había cambiado y no se ha creado ninguna copia. Se ha recargado; puedes volver a duplicar.',
      source_missing: 'El bancal ya no existe. Se ha recargado el plano.',
      success_one: 'Se ha creado 1 copia de «{name}».',
      success_many: 'Se han creado {count} copias de «{name}».',
      success_crops_one: 'Se ha creado 1 copia de «{name}» con sus cultivos.',
      success_crops_many:
        'Se han creado {count} copias de «{name}» con sus cultivos.',
      outside_one: 'Una copia quedó fuera del marco del plano.',
      outside_many: '{count} copias quedaron fuera del marco del plano.'
    },
    layout: {
      title: 'Disposición de {name}',
      subtitle: 'Coloca y mueve los bancales en el plano de este lugar.',
      loading: 'Cargando la disposición...',
      error: 'No se ha podido cargar la disposición de la localización.',
      data_loading: 'Cargando cultivos y asociaciones...',
      crops_error: 'No se pudieron cargar los cultivos',
      plants_error: 'No se pudieron cargar los datos de las plantas',
      associations_error: 'No se pudieron cargar las asociaciones',
      empty_title: 'Esta localización todavía no tiene bancales',
      empty_description:
        'Crea bancales en este lugar. Luego podrás colocarlos en el plano.',
      empty_action: 'Ir a mis bancales',
      empty_hint:
        'Crea el primer bancal de esta localización para empezar a disponerlo en el plano.',
      new_bed: 'Nuevo bancal',
      add_menu: {
        trigger: 'Añadir',
        label: 'Añadir al plano',
        group_growing_spaces: 'Espacios de cultivo',
        group_structures: 'Estructuras',
        option: {
          bed: 'Bancal',
          container: 'Maceta o contenedor',
          seedbed: 'Semillero',
          greenhouse: 'Invernadero'
        },
        disabled_dirty:
          'Guarda o descarta los cambios del plano antes de añadir.',
        disabled_saving: 'Espera a que termine el guardado del plano.'
      },
      not_found_title: 'Localización no encontrada',
      not_found_description:
        'La localización que buscas no existe o ha sido eliminada.',
      back_to_beds: 'Volver a mis bancales',
      back_to_locations: 'Volver a mis ubicaciones',
      canvas_label: 'Plano a escala de la disposición de bancales de {name}',
      canvas_hint:
        'Usa los controles para acercar, alejar y desplazar el plano.',
      bed_label: 'Bancal {name}, {width} por {height} centímetros',
      bed_label_round:
        'Bancal {name}, redondo de {diameter} centímetros de diámetro',
      bed_selected_label: 'Bancal {name} seleccionado',
      mode_group_label: 'Modo de la vista',
      designer_mode_group: 'Modo del diseñador',
      mode_read: 'Modo lectura',
      mode_position: 'Modo posición',
      mode_view: 'Ver',
      mode_position_short: 'Colocar',
      mode_plants: 'Sembrar',
      mode_view_desc: 'Consultar y explorar la disposición',
      mode_position_desc: 'Ubicar y orientar bancales',
      mode_plants_desc: 'Distribuir plantas en los bancales',
      layers_button: 'Capas',
      layers_popover_title: 'Capas visibles',
      layers_group_label: 'Capas visibles del plano',
      layer_names: 'Nombres de bancales',
      layer_dimensions: 'Líneas de cota',
      layer_plants: 'Plantas sembradas',
      layer_cardinal: 'Orientación cardinal',
      layer_grids: 'Cuadrículas agronómicas',
      floating_actions_label: 'Acciones de selección',
      actions_menu_trigger: 'Acciones del bancal {name}',
      rotate_cw: 'Girar 90 grados',
      rotate_ccw: 'Girar 90 grados a la izquierda',
      rotate_action: 'Rotar bancal',
      unplace_bed: 'Devolver a sin colocar',
      view_bed_anomalies: 'Ver plagas y enfermedades de este bancal',
      edit_bed_action: 'Editar bancal',
      delete_bed_action: 'Eliminar bancal',
      duplicate_selection: 'Duplicar seleccionadas',
      delete_selection: 'Eliminar seleccionadas',
      clear_selection: 'Limpiar selección',
      properties_title: 'Propiedades del bancal',
      properties_name_label: 'Nombre',
      properties_rename_inline: 'Modificar nombre',
      properties_dimensions_label: 'Dimensiones',
      properties_rotation_label: 'Rotación',
      properties_full_edit: 'Editar medidas completas',
      save_status_pending: 'Cambios pendientes',
      save_status_saving: 'Guardando cambios...',
      save_status_saved: 'Cambios guardados',
      save_status_discarded: 'Cambios descartados',
      empty_cta_place: 'Colocar primer bancal',
      empty_cta_create: 'Crear nuevo bancal',
      empty_no_placed: 'No hay bancales colocados en el plano.',
      empty_no_unplaced: 'No tienes bancales pendientes de colocar.',
      empty_tray_prompt:
        'Arrastra un bancal desde la bandeja o pulsa colocar para empezar.',
      shortcuts_button: 'Atajos de teclado',
      shortcuts_title: 'Atajos de teclado del diseñador',
      shortcuts_close: 'Cerrar panel de atajos',
      shortcut_mode_view: 'Modo Ver: 1',
      shortcut_mode_position: 'Modo Colocar: 2',
      shortcut_mode_plants: 'Modo Sembrar: 3',
      shortcut_tool_pointer: 'Puntero de selección: V',
      shortcut_tool_single: 'Siembra individual: P',
      shortcut_tool_brush: 'Brochas de siembra: B',
      shortcut_delete: 'Eliminar selección puesta por error: Supr',
      shortcut_duplicate: 'Duplicar selección: Ctrl + D',
      shortcut_escape: 'Limpiar selección o cerrar panel: Esc',
      shortcut_fit: 'Encajar en la vista: F',
      shortcut_save: 'Guardar distribución: Ctrl + S',
      shortcut_rotate_bed: 'Rotar bancal seleccionado: R',
      shortcut_unplace_bed: 'Devolver bancal a sin colocar: U',
      key_v: 'V',
      key_p: 'P',
      key_b: 'B',
      key_d: 'D',
      key_delete: 'Supr',
      key_esc: 'Esc',
      key_r: 'R',
      key_u: 'U',
      zoom_percent: '{percent}%',
      fit_to_view: 'Encajar en la vista',
      scale_bar_label: 'Escala: {meters} m',
      tray_title: 'Elementos sin colocar',
      tray_empty: 'No hay elementos sin colocar.',
      tray_place_action: 'Colocar el bancal {name} en el plano',
      unplace_action: 'Devolver {name} a sin colocar',
      manage_plants: 'Gestionar plantas de {name}',
      plants_mode_hint: 'Arrastra plantas al bancal o elige una para quitarla.',
      plants_mode_done: 'Terminar siembra',
      edit_bed: 'Editar el bancal {name}',
      delete_bed: 'Eliminar el bancal {name}',
      deselect_bed: 'Deseleccionar bancal',
      snap_label: 'Ajuste magnético a bancales vecinos',
      snap_group_label: 'Ajuste magnético',
      grid_snap_label: 'Ajustar a la rejilla',
      neighbor_snap_label: 'Ajustar a bancales vecinos',
      grid_snap_short: 'Rejilla',
      neighbor_snap_short: 'Bancales',
      show_names_label: 'Mostrar nombres de bancales',
      show_dimensions_label: 'Mostrar líneas de cota',
      show_cardinal_label: 'Mostrar orientación cardinal',
      show_plants_label: 'Mostrar plantas',
      plants_layer_label: 'Plantas sembradas en los bancales',
      rotation_label: 'Rotación en grados',
      rotation_hint: 'Entero entre 0 y 359 grados.',
      save: 'Guardar disposición',
      save_short: 'Guardar',
      saving: 'Guardando...',
      save_success: 'Disposición guardada.',
      discard: 'Descartar cambios',
      discard_short: 'Descartar',
      viewport_group_label: 'Controles del plano',
      floating_tools_label: 'Controles del lienzo',
      zoom_in: 'Acercar',
      zoom_out: 'Alejar',
      reset_view: 'Centrar y restablecer el zoom',
      adjusted_notice:
        'Se ajustaron las posiciones de estos bancales al guardar: {names}.',
      overlap_error:
        'Algunos bancales se solapan. Revisa su posición; los cambios siguen pendientes.',
      overlap_error_named:
        'Los bancales {names} se solapan. Revisa su posición; los cambios siguen pendientes.',
      concurrency_warning:
        'La disposición cambió en otro sitio. Hemos recargado los datos; revísalos antes de guardar.',
      discard_title: '¿Descartar los cambios?',
      discard_message:
        'Tienes cambios de disposición sin guardar. Si continúas, se perderán.',
      discard_confirm: 'Descartar',
      discard_cancel: 'Seguir editando',
      growth_status_label: 'Estado de {name}',
      growth_status_label_many: 'Estado de {count} cultivos',
      growth_status_mixed: 'Varios estados',
      growth_status_final_hint:
        'Estado final: ya no cuenta como vivo. Si es un error, elige otro estado',
      growth_status_unknown_hint:
        'Este estado no se puede cambiar desde la app',
      growth_status_unknown_skipped:
        'Los cultivos con estado no disponible no cambiarán',
      growth_status_confirm_title: '¿Marcar {name} como {status}?',
      growth_status_confirm_title_many:
        '¿Cambiar el estado de {count} cultivos a «{status}»?',
      growth_status_confirm_intro: 'Un cultivo cosechado o muerto:',
      growth_status_confirm_not_living: 'deja de contar como cultivo vivo;',
      growth_status_confirm_no_associations: 'no muestra asociaciones;',
      growth_status_confirm_no_transplant: 'no se puede trasplantar;',
      growth_status_confirm_no_reminders: 'no admite recordatorios nuevos.',
      growth_status_confirm_reversible:
        'Si te equivocas, puedes volver a cambiar el estado',
      growth_status_confirm_harvest_note:
        'Úsalo solo al final del cultivo. No sirve para cosechas parciales ni repetidas',
      growth_status_confirm_action: 'Marcar como {status}',
      delete_selection_description:
        'Para cultivos puestos por error. No cuenta para la rotación.',
      create_reminder: 'Crear recordatorio',
      reminder_blocked: {
        severalBeds:
          'Para crear un recordatorio, selecciona plantas de un solo bancal.',
        unsaved: 'Guarda las plantas nuevas antes de crear un recordatorio.',
        notLiving: 'Las plantas seleccionadas ya se cosecharon o murieron.'
      },
      retire_selection: 'Retirar del bancal (fin de ciclo)',
      retire_title: 'Retirar {name} del bancal',
      retire_title_many: 'Retirar {count} cultivos del bancal',
      retire_unsaved_excluded_one:
        '1 cultivo nuevo sin guardar se quitará del plano sin registrar nada.',
      retire_unsaved_excluded:
        '{count} cultivos nuevos sin guardar se quitarán del plano sin registrar nada.',
      retire_future_excluded_one:
        '1 cultivo no se retira porque entra en el bancal después de hoy. Se queda en el plano y seleccionado.',
      retire_future_excluded:
        '{count} cultivos no se retiran porque entran en el bancal después de hoy. Se quedan en el plano y seleccionados.',
      retire_reason_legend: 'Motivo del fin',
      retire_reason_required: 'Elige un motivo',
      retire_end_day_label: 'Día de fin',
      retire_end_day_hint: 'Entre el {min} y hoy.',
      retire_end_day_out_of_range: 'Elige un día entre el {min} y hoy',
      retire_warning:
        'Puedes deshacer la retirada mientras no guardes. Después es definitiva: si el motivo o el día están mal, tendrás que volver a colocar el cultivo como nuevo.',
      retire_confirm: 'Retirar del bancal',
      retire_cancel: 'Cancelar',
      thin_title: 'Aclarar una semilla de {name}',
      thin_note: 'Queda en el historial como muerta el día que elijas.',
      thin_day_label: 'Día del aclareo',
      thin_warning:
        'Puedes deshacer el aclareo mientras no guardes. Después es definitivo: si el día está mal, tendrás que volver a sembrar la semilla como nueva.',
      thin_confirm: 'Aclarar',
      greenhouse: {
        layer_label: 'Invernaderos',
        label: 'Invernadero {name}, {width} × {height} cm',
        environment_changed_one: 'El bancal «{name}» pasa a «Invernadero».',
        environment_changed_other:
          '{count} bancales pasan a «Invernadero»: {names}.',
        overlap: 'Los invernaderos «{a}» y «{b}» se solapan.',
        overlap_unnamed:
          'Dos invernaderos se solapan. Revisa su posición; los cambios siguen pendientes.',
        wall_crossing:
          'El bancal «{bed}» cruza la pared del invernadero «{greenhouse}». Mételo entero dentro o sácalo entero fuera.',
        wall_crossing_unnamed:
          'Un bancal cruza la pared de un invernadero. Mételo entero dentro o sácalo entero fuera.',
        more_conflicts_one: 'y 1 conflicto más.',
        more_conflicts_many: 'y {count} conflictos más.',
        drag_hint: 'Arrastra la pared o la etiqueta para mover el invernadero.',
        deselect: 'Deseleccionar invernadero',
        no_room: 'No hay hueco libre para el invernadero {name}.',
        actions: {
          trigger: 'Acciones de {name}',
          edit: 'Editar',
          rotate: 'Girar',
          unplace: 'Sacar del plano',
          place: 'Colocar',
          delete: 'Borrar',
          tray_place: 'Colocar el invernadero {name}',
          disabled_dirty:
            'Guarda o descarta los cambios del plano antes de editar o borrar un invernadero.'
        },
        tray_badge: 'Invernadero',
        add: 'Añadir invernadero',
        disabled_dirty:
          'Guarda o descarta los cambios del plano antes de añadir un invernadero.',
        disabled_saving: 'Espera a que termine el guardado del plano.',
        created: 'Invernadero «{name}» añadido.',
        created_unplaced:
          'Invernadero «{name}» añadido sin colocar: no hay hueco libre en el plano.',
        not_found: 'El invernadero ya no existe. Hemos recargado el plano.',
        create_unconfirmed:
          'No pudimos confirmar el alta del invernadero. Hemos recargado el plano.',
        form: {
          create_title: 'Añadir invernadero',
          create_submit: 'Añadir',
          edit_title: 'Editar invernadero',
          edit_submit: 'Guardar',
          cancel: 'Cancelar',
          help: 'Una estructura que protege tus bancales. Los bancales que queden dentro pasan a entorno «Invernadero».',
          name_label: 'Nombre',
          name_placeholder: 'Invernadero norte',
          width_label: 'Ancho (cm)',
          width_placeholder: '600',
          height_label: 'Largo (cm)',
          height_placeholder: '300',
          name_required: 'Escribe un nombre.',
          name_too_long: 'El nombre admite hasta 100 caracteres.',
          width_invalid: 'Escribe un ancho mayor que 0.',
          height_invalid: 'Escribe un largo mayor que 0.',
          overlap_error:
            'El invernadero se solaparía con el invernadero «{name}».',
          boundary_error:
            'El bancal «{name}» cruzaría la pared del invernadero.'
        }
      }
    },
    cardinal: {
      compass_hud_label: 'Brújula y orientación cardinal',
      compass_drag_hint: 'Arrastra para girar',
      terrain_north_title: 'Norte del terreno: {angle}°',
      terrain_north_default: 'Norte estándar del plano (0°)',
      bed_heading_title: 'Rumbo del bancal: {angle}° {wind}',
      calibrate_north_action: 'Guardar',
      calibrating_north: 'Guardando...',
      point_north: 'N',
      point_east: 'E',
      point_south: 'S',
      point_west: 'O',
      wind_north: 'Norte',
      wind_northeast: 'Noreste',
      wind_east: 'Este',
      wind_southeast: 'Sureste',
      wind_south: 'Sur',
      wind_southwest: 'Suroeste',
      wind_west: 'Oeste',
      wind_northwest: 'Noroeste',
      edge_north_label: 'Lado orientado al Norte',
      edge_east_label: 'Lado orientado al Este',
      edge_south_label: 'Lado orientado al Sur',
      edge_west_label: 'Lado orientado al Oeste'
    },
    placement: {
      growthStatusValues: {
        seeded: 'Sembrado',
        planted: 'Plantado',
        growing: 'Creciendo',
        harvested: 'Cosechado (cultivo terminado)',
        dead: 'Muerto',
        unknown: 'No disponible'
      },
      palette_title: 'Catálogo botánico',
      palette_open: 'Abrir catálogo de plantas',
      palette_close: 'Cerrar catálogo de plantas',
      search_label: 'Buscar planta',
      search_placeholder: 'Busca por nombre o especie',
      palette_loading: 'Cargando el catálogo...',
      palette_error: 'No se ha podido cargar el catálogo de plantas.',
      palette_empty: 'No hay plantas que coincidan con la búsqueda.',
      palette_create_plant: 'Añadir plantas al catálogo',
      palette_empty_favorites:
        'Aún no has marcado ninguna planta como favorita.',
      palette_search_prompt:
        'Busca una planta por nombre o elige tus favoritas para empezar.',
      source_label: 'Origen de las plantas',
      source_all: 'Todo el catálogo',
      source_favorites: 'Mis favoritas',
      same_position: 'Ya hay un cultivo en ese punto.',
      plant_spacing: 'Marco de plantación: {spacing} cm',
      vital_radius: 'Radio vital: {radius} cm',
      plant_drag_hint: 'Arrastra la planta al bancal para sembrarla.',
      plant_place_action: 'Sembrar {name}',
      placing_active_short: 'Sembrando: {name}',
      placing_cancel: 'Cancelar siembra',
      manual_action: 'Introducir coordenadas',
      crop_label: '{name} en {x}, {y} centímetros',
      crop_label_conflict: '{name}, en {x}, {y} centímetros, impide guardar',
      crop_label_conflict_peer:
        '{name}, en {x}, {y} centímetros, choca con un cultivo que impide guardar',
      crop_label_with_status: '{name}, {status}, en {x}, {y} centímetros',
      crop_label_conflict_with_status:
        '{name}, {status}, en {x}, {y} centímetros, impide guardar',
      crop_label_conflict_peer_with_status:
        '{name}, {status}, en {x}, {y} centímetros, choca con un cultivo que impide guardar',
      crop_species: '{name}',
      no_changes: 'Sin cambios pendientes',
      saving: 'Guardando...',
      save_error: 'No se ha podido guardar la distribución.',
      save_success: 'Cambios guardados.',
      save_failure: {
        bounds:
          'Un cultivo queda fuera del bancal. Lo hemos marcado en el plano; muévelo dentro y vuelve a guardar.',
        bounds_with_size:
          'Un cultivo queda fuera del bancal ({width} × {height} cm). Lo hemos marcado en el plano; muévelo dentro y vuelve a guardar.',
        internal_spacing:
          'Dos de los cultivos que estás guardando están demasiado juntos. Los hemos marcado en el plano.',
        internal_spacing_with_distance:
          'Dos de los cultivos que estás guardando están demasiado juntos: {distance} cm de {minRequired} cm mínimos. Los hemos marcado en el plano.',
        existing_spacing:
          'Un cultivo choca con otro que ya estaba en el bancal. Los hemos marcado en el plano.',
        existing_spacing_with_distance:
          'Un cultivo choca con otro que ya estaba en el bancal: {distance} cm de {minRequired} cm mínimos. Los hemos marcado en el plano.',
        same_position:
          'Hay dos cultivos en la misma posición del semillero. Los hemos marcado en el plano.',
        concurrent_modification:
          'El bancal cambió mientras guardabas. Lo hemos recargado y tus cambios pendientes siguen ahí; revisa el plano y pulsa «Guardar cambios» de nuevo.',
        precondition_failed:
          'Algún cultivo cambió en otro sitio. Hemos recargado los bancales y tus cambios pendientes siguen ahí; revisa el plano y vuelve a guardar.',
        payload_too_large:
          'No se ha podido guardar: el cambio es demasiado grande para enviarlo.',
        general_conflict:
          'El servidor ha rechazado el guardado por un conflicto. Revisa los cambios pendientes y vuelve a intentarlo.'
      },
      save_changes: 'Guardar cambios',
      save_changes_count: 'Guardar cambios ({count})',
      announce_collision:
        'Colisión detectada con otro cultivo. No se puede soltar aquí.',
      announce_out_of_bounds:
        'La posición queda fuera del bancal. No se puede soltar aquí.',
      announce_moved: 'Cultivo movido a {x}, {y} centímetros.',
      unsaved_title: '¿Salir sin guardar?',
      unsaved_message:
        'Tienes cambios de distribución sin guardar. Si continúas, se perderán.',
      unsaved_confirm: 'Salir',
      unsaved_cancel: 'Seguir editando',
      discard_changes: 'Descartar cambios',
      discard_title: '¿Descartar cambios?',
      discard_message: 'Se perderán los cambios de siembra sin guardar.',
      discard_confirm: 'Descartar',
      discard_cancel: 'Cancelar',
      tools_toolbar_label: 'Herramientas de siembra y selección',
      tool_select: 'Seleccionar y mover en grupo',
      tool_brush: 'Brochas de siembra',
      tool_select_short: 'Seleccionar',
      tool_single_plant_short: 'Individual',
      tool_brush_short: 'Brocha',
      brush_pattern_label: 'Patrón de brocha',
      brush_single_row: 'Hilera simple',
      brush_double_row: 'Doble hilera',
      brush_staggered_triangle: 'Tresbolillo (triangular)',
      clear_selection: 'Deseleccionar todo',
      group_selected_count: '{count} plantas seleccionadas',
      group_selection_hint:
        'Arrastra sobre las plantas de un bancal para seleccionarlas en grupo',
      brush_result_summary:
        'Se colocaron {planted} de {total} plantas; {omitted} omitidas por colisión o desbordamiento',
      brush_result_all: 'Se colocaron {planted} plantas',
      brush_result_one: 'Se colocó 1 planta',
      brush_result_none:
        'No se colocó ninguna planta: todas colisionan o desbordan el bancal',
      brush_requires_plant:
        'Selecciona primero una planta del catálogo para usar las brochas de siembra',
      group_move_conflict:
        'Movimiento bloqueado: alguna planta colisiona o desborda el bancal',
      brush_preview_layer_label: 'Previsualización del trazo de brocha',
      marquee_layer_label: 'Área de selección del bancal'
    },
    associations: {
      layer_toggle: 'Asociaciones biológicas',
      layer_toggle_active: 'Ocultar asociaciones biológicas',
      layer_toggle_inactive: 'Mostrar asociaciones biológicas',
      filter_mode_label: 'Filtro de asociaciones',
      filter_all: 'Todas las asociaciones',
      filter_detrimental_only: 'Solo incompatibilidades',
      link_beneficial_label:
        'Asociación simbiótica entre {plantA} y {plantB}, a {distance} cm',
      link_detrimental_label:
        'Incompatibilidad entre {plantA} y {plantB}, a {distance} cm',
      link_warning_priority_label:
        'Incompatibilidad con efectos mixtos entre {plantA} y {plantB}, a {distance} cm',
      badge_cross_bed: 'Entre bancales',
      badge_intra_bed: 'Mismo bancal',
      modal_title: 'Fundamento agronómico de la asociación',
      modal_close: 'Cerrar detalles de la asociación',
      polarity_beneficial: 'Asociación beneficiosa / Simbiótica',
      polarity_detrimental: 'Incompatibilidad perjudicial',
      mixed_warning_notice:
        'Advertencia: Estas plantas se ayudan y se dañan a la vez. Es mejor separarlas para cuidar el huerto.',
      distance_label: 'Distancia física',
      distance_value: '{distance} cm (alcance efectivo: {reach} cm)',
      reach_bed_wide: 'Efectiva en todo el bancal (sin límite)',
      strength_label: 'Fuerza de la interacción ({strength} de 5)',
      strength_value: '{strength} / 5',
      mechanism_label: 'Mecanismo ecológico',
      reason_label: 'Fundamento botánico',
      concurrent_effects_title: 'Efectos biológicos concurrentes ({count})',
      concurrent_beneficial: 'Efecto beneficioso',
      concurrent_detrimental: 'Efecto perjudicial',
      panel_section_title: 'Asociaciones biológicas activas',
      panel_empty: 'Sin asociaciones activas con las plantas vecinas',
      inspect_action: 'Inspeccionar asociación',
      crop_modal_title: 'Asociaciones de {name}',
      crop_modal_close: 'Cerrar asociaciones de la planta',
      crop_modal_count: '{count} especies relacionadas',
      crop_modal_empty: 'Sin asociaciones activas con las plantas vecinas',
      crop_neighbor_distance: 'a {distance} cm',
      crop_neighbor_closest: 'a {distance} cm (más cercana)',
      crop_neighbor_instances: '{count} ejemplares'
    },
    export: {
      button_label: 'Exportar a PDF',
      button_short: 'Exportar',
      modal_title: 'Exportar ficha técnica a PDF',
      modal_subtitle:
        'Configura el contenido y las láminas del documento imprimible',
      section_content: 'Contenidos a incluir',
      option_location_layout: 'Plano general de la ubicación',
      option_bed_sheets: 'Planos individuales de bancales',
      option_plant_list: 'Lista y resumen de plantas por bancal',
      section_layers: 'Elementos técnicos del plano',
      layer_dimensions: 'Líneas de cota métricas',
      layer_grid: 'Malla agrícola / cuadrícula',
      layer_compass: 'Orientación Norte / Rosa de los vientos',
      section_beds: 'Bancales a incluir',
      beds_select_all: 'Marcar todos',
      beds_deselect_all: 'Desmarcar todos',
      beds_empty: 'No hay bancales emplazados en esta ubicación',
      action_cancel: 'Cancelar',
      action_download: 'Descargar PDF',
      generating: 'Generando documento...',
      toast_success: 'Ficha técnica PDF descargada con éxito',
      toast_error: 'No se pudo generar el documento PDF. Inténtalo de nuevo.',
      pdf_overview_title: 'Plano general de la ubicación',
      pdf_sheet_bed: 'Bancal: {name}',
      pdf_sheet_location: 'Ubicación: {name}',
      pdf_sheet_dimensions: 'Dimensiones: {width} × {height} cm',
      pdf_sheet_date: 'Fecha: {date}',
      pdf_table_key: 'Clave',
      pdf_table_crop: 'Cultivo',
      pdf_table_scientific: 'Nombre científico',
      pdf_table_family: 'Familia botánica',
      pdf_table_units: 'Unidades',
      pdf_empty_bed: 'Sin cultivos sembrados (plantilla de campo en blanco)',
      pdf_dimension_cm: '{value} cm',
      pdf_north_label: 'N',
      pdf_azimuth_degrees: '{value}°'
    }
  }
};

registerMessages(bedsMessages);

import { registerMessages } from '../core/registry';

export const anomalyMessages = {
  anomaly: {
    title: 'Anomalías',
    subtitle: 'Plagas, enfermedades y desórdenes de los cultivos.',
    empty: 'No hay anomalías que coincidan con los filtros.',
    empty_catalog: 'Aún no hay anomalías registradas.',
    list_error: 'No se han podido cargar las anomalías.',
    scientific_name_missing: 'Sin nombre científico',
    open_detail: 'Ver ficha de {name}',
    go_to_first_page: 'Ir a la primera página',
    page_size: 'Mostrar',
    catalog: {
      new_anomaly: 'Nueva anomalía'
    },
    categoryValues: {
      pest: 'Plaga',
      disease: 'Enfermedad',
      disorder: 'Desorden'
    },
    remedyPurposeValues: {
      preventive: 'Preventivo',
      curative: 'Curativo'
    },
    statusValues: {
      ACTIVE: 'Activa',
      DELETED: 'Eliminada'
    },
    filters: {
      category: 'Categoría',
      category_any: 'Todas las categorías',
      clear: 'Limpiar filtros'
    },
    sort: {
      label: 'Ordenar por',
      name_asc: 'Nombre (A-Z)',
      name_desc: 'Nombre (Z-A)',
      slug_asc: 'Slug (A-Z)',
      slug_desc: 'Slug (Z-A)'
    },
    detail: {
      loading: 'Cargando anomalía...',
      edit: 'Editar',
      delete: 'Eliminar',
      deleting: 'Eliminando...',
      delete_confirm_title: 'Eliminar anomalía',
      delete_confirm_message:
        'La gente ya no verá esta anomalía. ¿Quieres borrarla?',
      delete_confirm_action: 'Eliminar',
      delete_error: 'No se ha podido eliminar la anomalía.',
      delete_conflict:
        'La anomalía fue modificada por otro usuario. Recarga la ficha para ver los datos más recientes.',
      delete_reload: 'Recargar ficha',
      scientific_name: 'Nombre científico',
      category: 'Categoría',
      slug: 'Identificador',
      deleted_at: 'Eliminada el {date}',
      no_data: 'Sin datos registrados.'
    },
    sections: {
      description: 'Descripción',
      symptoms: 'Síntomas',
      damage: 'Daños',
      causes: 'Causas',
      affectedCrops: 'Cultivos afectados',
      prevention: 'Prevención',
      treatment: 'Tratamiento',
      naturalEnemies: 'Enemigos naturales',
      confused_with: 'Diagnóstico diferencial',
      risk_season: 'Temporada de riesgo',
      infection_criteria: 'Condiciones de infección'
    },
    risk_season: {
      title: 'Temporada de riesgo',
      infection_title: 'Condiciones de infección',
      approximate: 'Aproximado',
      sources: 'Fuentes ({count})',
      media_temp_min: 'media ≥ {min} °C',
      media_temp_max: 'media ≤ {max} °C',
      media_temp_range: 'entre {min} y {max} °C',
      min_temp: 'mínima ≥ {temp} °C',
      humid_hours: '{hours} h de humedad',
      min_precipitation: '≥ {mm} mm de lluvia',
      consecutive_days_single: 'en un día',
      consecutive_days_plural: 'en {days} días consecutivos'
    },
    carousel: {
      label: 'Galería de imágenes de la anomalía',
      roledescription: 'carrusel',
      slide_roledescription: 'diapositiva',
      prev: 'Imagen anterior',
      next: 'Imagen siguiente',
      dot_label: 'Ir a la imagen {current} de {total}',
      slide_label: 'Imagen {current} de {total}'
    },
    hero: {
      source: 'Fuente: {source}'
    },
    resources: {
      title: 'Recursos',
      video_title: 'Vídeo sobre la anomalía',
      videos: 'Vídeos',
      articles: 'Artículos'
    },
    remedies: {
      title: 'Remedios del catálogo',
      sources_count: 'Fuentes ({count})'
    },
    form: {
      title_create: 'Nueva anomalía',
      title_edit: 'Editar anomalía',
      subtitle_create:
        'Registra una plaga, enfermedad o desorden en el catálogo.',
      subtitle_edit: 'Modifica los datos de la anomalía.',
      sections: {
        resources: 'Fotografías y recursos',
        images: 'Fotografías',
        videos: 'Vídeos (ej. YouTube)',
        articles: 'Artículos y referencias',
        confused_with: 'Diagnóstico diferencial',
        remedies: 'Remedios catalogados',
        risk_season: 'Temporada de riesgo',
        infection_criteria: 'Criterios de infección'
      },
      remedies: {
        title: 'Remedios catalogados',
        empty: 'No hay remedios vinculados a esta anomalía.',
        add_button: 'Vincular remedio',
        select_placeholder: 'Selecciona un insumo activo...',
        select_label: 'Insumo del catálogo',
        priority_badge: '#{priority}',
        move_up: 'Subir prioridad de {name}',
        move_down: 'Bajar prioridad de {name}',
        remove: 'Eliminar remedio {name}',
        purposes_legend: 'Propósitos agronómicos',
        purpose_preventive: 'Preventivo',
        purpose_curative: 'Curativo',
        inactive_badge: 'Inactivo / Retirado',
        sources_summary: 'Fuentes acreditadas ({count})',
        add_source: 'Añadir fuente acreditada',
        source_url: 'URL de la fuente',
        source_url_placeholder: 'https://...',
        source_type: 'Tipo de recurso',
        source_title: 'Título (opcional)',
        source_title_placeholder: 'Ej. Ficha técnica de eficacia',
        source_org: 'Organismo o entidad (opcional)',
        source_org_placeholder: 'Ej. INIA / Estación Agronómica',
        remove_source: 'Eliminar fuente',
        source_types: {
          article: 'Artículo',
          video: 'Vídeo',
          image: 'Fotografía'
        },
        max_reached: 'Se ha alcanzado el límite de 200 remedios.',
        all_added: 'Todos los insumos activos ya están vinculados.'
      },
      fields: {
        name: 'Nombre común',
        name_placeholder: 'Ej. Pulgón verde',
        scientific_name: 'Nombre científico',
        scientific_name_placeholder: 'Ej. Myzus persicae',
        slug: 'Slug para URL',
        slug_placeholder: 'ej-pulgon-verde',
        slug_hint:
          'Identificador en minúsculas y separado por guiones. No se podrá cambiar después.',
        slug_locked_hint: 'El slug no se puede modificar.',
        category: 'Categoría',
        category_placeholder: 'Selecciona una categoría',
        description: 'Descripción',
        description_placeholder: 'Resumen de la anomalía...',
        list_hint: 'Introduce una línea por elemento.',
        symptoms_placeholder: 'Un síntoma por línea...',
        damage_placeholder: 'Un daño por línea...',
        causes_placeholder: 'Una causa por línea...',
        affectedCrops_placeholder: 'Un cultivo por línea...',
        prevention_placeholder: 'Una medida preventiva por línea...',
        treatment_placeholder: 'Un tratamiento por línea...',
        naturalEnemies_placeholder: 'Un enemigo natural por línea...',
        add_image: 'Añadir fotografía',
        image_url: 'URL de la imagen',
        image_url_placeholder: 'https://...',
        image_title: 'Pie de foto o título',
        image_title_placeholder: 'Ej. Síntomas visibles en el envés',
        image_source: 'Fuente o autor',
        image_source_placeholder: 'Ej. INIA / Banco de imágenes',
        remove_image: 'Eliminar fotografía',
        add_video: 'Añadir enlace de vídeo',
        video_url: 'URL del vídeo',
        video_url_placeholder: 'https://www.youtube.com/watch?v=...',
        video_title: 'Título del vídeo',
        video_title_placeholder: 'Ej. Identificación en campo',
        remove_video: 'Eliminar vídeo',
        add_article: 'Añadir artículo o referencia',
        article_url: 'URL del artículo',
        article_url_placeholder: 'https://...',
        article_title: 'Título del artículo o recurso',
        article_title_placeholder: 'Ej. Ficha técnica de control integrado',
        remove_article: 'Eliminar artículo',
        confused_with: 'Se confunde con (diagnóstico diferencial)',
        confused_with_placeholder: 'Un slug por línea (ej. pulgon-negro)...',
        confused_with_hint: 'Introduce un identificador de anomalía por línea.',
        confused_with_count: '{count} identificadores',
        has_risk_season: 'Incluir temporada de riesgo',
        risk_season_months: 'Meses de actividad',
        risk_season_temp_min: 'Temperatura media mínima (°C)',
        risk_season_temp_min_placeholder: 'Ej. 10',
        risk_season_temp_max: 'Temperatura media máxima (°C)',
        risk_season_temp_max_placeholder: 'Ej. 30',
        risk_season_approximate: 'Datos de temporada aproximados',
        risk_season_sources: 'Fuentes bibliográficas de temporada',
        risk_season_sources_placeholder: 'Una fuente por línea...',
        has_infection_criteria: 'Incluir criterios de infección',
        infection_consecutive_days: 'Días consecutivos de condiciones',
        infection_min_temp: 'Temperatura mínima diaria (°C)',
        infection_min_temp_placeholder: 'Ej. 10',
        infection_mean_temp_min: 'Temperatura media mínima para infección (°C)',
        infection_mean_temp_min_placeholder: 'Ej. 12',
        infection_mean_temp_max: 'Temperatura media máxima para infección (°C)',
        infection_mean_temp_max_placeholder: 'Ej. 28',
        infection_humid_hours: 'Horas con humedad relativa ≥ 90 %',
        infection_humid_hours_placeholder: 'Ej. 12',
        infection_min_precipitation: 'Precipitación mínima diaria (mm)',
        infection_min_precipitation_placeholder: 'Ej. 10',
        infection_approximate: 'Criterios de infección aproximados',
        infection_sources: 'Fuentes bibliográficas de infección',
        infection_sources_placeholder: 'Una fuente por línea...'
      },
      validation: {
        required_field: 'Este campo es obligatorio.',
        invalid_slug:
          'Usa solo letras minúsculas, números y guiones. Máximo 120 caracteres.',
        name_too_long: 'Máximo 200 caracteres.',
        text_too_long: 'Máximo 2000 caracteres.',
        invalid_category: 'Selecciona una categoría válida.',
        list_line_too_long: 'Cada línea admite como máximo 2000 caracteres.',
        invalid_resource_url:
          'La URL del recurso debe comenzar por http:// o https:// y tener como máximo 2048 caracteres.',
        invalid_confused_slug:
          'Cada identificador usa minúsculas, números y guiones. Máximo 120 caracteres.',
        confused_slug_self: 'La anomalía no puede confundirse consigo misma.',
        confused_slug_max: 'No se pueden añadir más de 200 identificadores.',
        resources_max: 'No se pueden añadir más de 200 recursos en total.',
        remedy_inactive:
          'Debes retirar los remedios inactivos antes de guardar.',
        remedies_max: 'No se pueden añadir más de 200 remedios.',
        remedy_duplicate: 'El insumo ya está vinculado a esta anomalía.',
        invalid_remedy_resource_url:
          'La URL de la fuente debe comenzar por http:// o https:// y tener como máximo 2048 caracteres.',
        remedy_resource_title_too_long:
          'El título de la fuente no puede superar los 200 caracteres.',
        remedy_resource_source_too_long:
          'El organismo de la fuente no puede superar los 200 caracteres.',
        risk_season_months_required: 'Selecciona al menos un mes de actividad.',
        risk_season_band_empty:
          'Indica al menos una temperatura media mínima o máxima.',
        risk_season_temp_invalid: 'La temperatura debe estar entre -5 y 50 °C.',
        risk_season_temp_range_invalid:
          'La temperatura mínima debe ser menor que la máxima.',
        infection_consecutive_days_invalid:
          'Los días consecutivos deben ser entre 1 y 3.',
        infection_thermal_required:
          'Indica al menos una temperatura mínima o media.',
        infection_moisture_required:
          'Indica al menos un requisito de humedad (horas o lluvia).',
        infection_humid_hours_invalid:
          'Las horas de humedad deben ser un número entero entre 1 y 24.',
        infection_precipitation_invalid:
          'La precipitación debe ser mayor que 0 y menor o igual a 100 mm.',
        infection_disease_only:
          'Solo para enfermedades con temporada de riesgo.',
        summary:
          'Revisa el formulario: hay errores o faltan datos obligatorios.'
      },
      conflict: {
        title: 'Conflicto de edición',
        message:
          'La anomalía fue modificada por otro usuario. Recarga la ficha para ver los datos más recientes.',
        reload_button: 'Recargar ficha'
      },
      duplicate_error: 'Ya existe una anomalía registrada con este slug.',
      session_expired:
        'Tu sesión ha caducado. Inicia sesión de nuevo; los datos del formulario se conservan en esta pantalla.',
      login_again: 'Iniciar sesión',
      cancel_confirm: 'Hay cambios sin guardar. ¿Deseas descartarlos y salir?'
    }
  }
} as const;

registerMessages(anomalyMessages);

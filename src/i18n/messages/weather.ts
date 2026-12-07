import { registerMessages } from '../core/registry';

export const weatherMessages = {
  weather: {
    tabs: {
      group: 'Vistas de la ubicación',
      plano: 'Plano',
      clima: 'Clima',
      plagas: 'Plagas y enfermedades',
      plagasShort: 'Plagas'
    },
    subviews: {
      group: 'Tipo de consulta del clima',
      forecast: 'Previsión',
      history: 'Histórico'
    },
    forecast: {
      title: 'Previsión del tiempo',
      horizon_label: 'Horizonte',
      horizon_option: '{days} días',
      updated_at: 'Actualizado el {date}',
      empty: 'No hay previsión disponible para esta ubicación.',
      loading: 'Cargando la previsión...'
    },
    history: {
      title: 'Histórico del tiempo',
      from_label: 'Desde',
      to_label: 'Hasta',
      loading: 'Cargando el histórico...',
      empty: 'No hay registros para el rango seleccionado.',
      no_data: 'Sin datos',
      no_data_range: 'Sin datos del {from} al {to}',
      range_invalid_future: 'La fecha final no puede ser futura.',
      range_invalid_order:
        'La fecha inicial debe ser anterior o igual a la final.',
      range_invalid_span: 'El rango no puede superar los {max} días.'
    },
    view: {
      group: 'Formato de visualización',
      table: 'Tabla',
      chart: 'Gráfico'
    },
    table: {
      caption: 'Clima por día',
      date: 'Fecha',
      temperature: 'Temperatura',
      min: 'Mín.',
      max: 'Máx.',
      mean: 'Media',
      precipitation: 'Precipitación',
      unavailable: 'No disponible',
      temperature_value: '{value} °C',
      precipitation_value: '{value} mm',
      soil_point_layer: '{depth} cm: {value} {unit}',
      soil_band_layer: '{from}–{to} cm: {value} {unit}',
      photoperiod_daylight: '{hours} h de luz',
      photoperiod_sun: 'Orto: {sunrise} · Ocaso: {sunset}',
      wind_summary: '{speed} km/h (racha {gusts} km/h)',
      moon_times: 'Salida: {rise} · Puesta: {set}'
    },
    chart: {
      label: 'Gráfico del clima por día',
      temperature_series: 'Temperatura (°C)',
      precipitation_series: 'Precipitación (mm)',
      legend_label: 'Series de la gráfica'
    },
    selector: {
      group: 'Variables agronómicas',
      clear: 'Limpiar selección',
      default: 'Restaurar por defecto'
    },
    variables: {
      et0: 'Evapotranspiración (ET₀)',
      vpd: 'Déficit de presión de vapor (VPD)',
      soilTemperature: 'Temperatura del suelo',
      soilMoisture: 'Humedad del suelo',
      photoperiod: 'Fotoperiodo',
      relativeHumidity: 'Humedad relativa',
      precipitationProbability: 'Probabilidad de precipitación',
      precipitationHours: 'Horas de precipitación',
      wind: 'Viento',
      solarRadiation: 'Radiación solar',
      weatherCode: 'Estado del tiempo',
      leafWetness: 'Mojadura foliar',
      moon: 'Fase lunar'
    },
    units: {
      et0: 'mm',
      vpd: 'kPa',
      soilTemperature: '°C',
      soilMoisture: 'm³/m³',
      photoperiod: 's',
      relativeHumidity: '%',
      precipitationProbability: '%',
      precipitationHours: 'h',
      wind: 'km/h',
      solarRadiation: 'MJ/m²',
      weatherCode: '',
      leafWetness: '%',
      moon: ''
    },
    wmo: {
      code_0: 'Cielo despejado',
      code_1: 'Principalmente despejado',
      code_2: 'Parcialmente nublado',
      code_3: 'Nublado',
      code_45: 'Niebla',
      code_48: 'Niebla con escarcha',
      code_51: 'Llovizna ligera',
      code_53: 'Llovizna moderada',
      code_55: 'Llovizna densa',
      code_56: 'Llovizna helada ligera',
      code_57: 'Llovizna helada densa',
      code_61: 'Lluvia débil',
      code_63: 'Lluvia moderada',
      code_65: 'Lluvia fuerte',
      code_66: 'Lluvia helada ligera',
      code_67: 'Lluvia helada fuerte',
      code_71: 'Nieve débil',
      code_73: 'Nieve moderada',
      code_75: 'Nieve fuerte',
      code_77: 'Granos de nieve',
      code_80: 'Chubascos débiles',
      code_81: 'Chubascos moderados',
      code_82: 'Chubascos violentos',
      code_85: 'Chubascos de nieve débiles',
      code_86: 'Chubascos de nieve fuertes',
      code_95: 'Tormenta',
      code_96: 'Tormenta con granizo débil',
      code_99: 'Tormenta con granizo fuerte'
    },
    moon_phases: {
      new: 'Luna nueva',
      waxing_crescent: 'Creciente cóncava',
      first_quarter: 'Cuarto creciente',
      waxing_gibbous: 'Creciente gibosa',
      full: 'Luna llena',
      waning_gibbous: 'Menguante gibosa',
      last_quarter: 'Cuarto menguante',
      waning_crescent: 'Menguante cóncava'
    },
    stale: {
      title: 'Previsión posiblemente desactualizada',
      description:
        'Se muestra una previsión guardada del {date} porque el proveedor del tiempo no está disponible.'
    },
    zone: {
      note: 'El clima corresponde a la zona (celda) de la ubicación, no al punto exacto.'
    },
    missing: {
      title: 'Esta ubicación no tiene coordenadas',
      description: 'Añade las coordenadas para consultar el clima de su zona.',
      action: 'Definir la ubicación'
    },
    error: {
      forecast: 'No se ha podido cargar la previsión del tiempo.',
      history: 'No se ha podido cargar el histórico del tiempo.',
      retry: 'Reintentar'
    }
  }
} as const;

registerMessages(weatherMessages);

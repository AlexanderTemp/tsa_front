/** Solo textos de componentes y utilidades compartidas; los de cada feature viven en la propia feature. */
export const uiText = {
  dataTable: {
    empty: 'No hay datos disponibles.',
    loading: 'Cargando datos...',
  },
  errors: {
    connectionLost: 'Sin conexión a internet. Verifica tu red e intenta nuevamente.',
    connectionUnknown: 'Error de conexión desconocido',
    requestSigningFailed: 'No se pudo preparar la solicitud de forma segura. Actualiza el navegador e intenta nuevamente.',
    requestSigningRequiresHttps: 'Para firmar las solicitudes al acceder por IP, abre la aplicación mediante HTTPS.',
    requestTimeout: 'La solicitud tardó demasiado en responder. Intenta nuevamente.',
    unexpected: 'Ocurrió un error inesperado',
  },
  actions: {
    cancel: 'Cancelar',
    close: 'Cerrar',
    retry: 'Reintentar',
    save: 'Guardar',
  },
  a11y: {
    skipToContent: 'Saltar al contenido principal',
  },
} as const

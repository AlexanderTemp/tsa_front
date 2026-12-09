// Fuera del manifest: las herramientas lo importan, y si lo tomaran del manifest, que a su vez carga sus páginas, el
// ciclo impediría que Vite las actualizara en caliente.
export const devToolsPaths = {
  componentCatalog: '/__dev/componentes',
  contractChecker: '/__dev/contrato-backend',
  featureBuilder: '/__dev/features',
  flowMap: '/__dev/flujo',
  formBuilder: '/__dev/formularios',
  iconCatalog: '/__dev/iconos',
} as const

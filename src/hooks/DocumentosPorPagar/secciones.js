// Secciones del grupo Contabilidad → Documentos por pagar. Una sola fuente para
// el Sidebar, el Home y las rutas /contabilidad/documentos-por-pagar/<slug>.
export const BASE_PATH = '/contabilidad/documentos-por-pagar';

export const SECCIONES = [
  { slug: 'catalogo', title: 'Facturas por pagar', description: 'Consulta y administra las facturas por pagar.', enabled: true },
  { slug: 'implementacion', title: 'Implementación', description: 'Carga las facturas por pagar al implementar el sistema.', enabled: true },
  { slug: 'nomina', title: 'Documentos por pagar nómina', description: 'Gestiona los documentos por pagar generados por nómina.', enabled: false },
  { slug: 'buscar', title: 'Buscar documentos por pagar', description: 'Busca documentos por pagar por proveedor, número o estado.', enabled: false },
  { slug: 'cambio-de-estado', title: 'Cambio de estado', description: 'Cambia el estado de los documentos por pagar.', enabled: false },
  { slug: 'doc-equivalente-factura', title: 'Doc. equivalente a factura', description: 'Gestiona los documentos equivalentes a factura.', enabled: false },
];

export const hrefSeccion = (slug) => `${BASE_PATH}/${slug}`;
export const getSeccion = (slug) => SECCIONES.find((s) => s.slug === slug);

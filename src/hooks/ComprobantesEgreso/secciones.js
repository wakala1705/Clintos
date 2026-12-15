// Secciones del grupo Contabilidad → Comprobantes de egreso. Una sola fuente para
// el Sidebar, el Home y las rutas /contabilidad/comprobantes-de-egreso/<slug>.
export const BASE_PATH = '/contabilidad/comprobantes-de-egreso';
export const TITULO = 'Comprobantes de egreso';

export const SECCIONES = [
  { slug: 'catalogo-pagos-terceros', title: 'Catálogo pagos a terceros', description: 'Administra el catálogo de pagos a terceros.', enabled: false },
  { slug: 'pagos-cuentas-por-pagar', title: 'Pagos cuentas por pagar', description: 'Registra los pagos de cuentas por pagar.', enabled: true },
  { slug: 'anticipos', title: 'Anticipos', description: 'Registra y consulta los anticipos a terceros.', enabled: true },
  { slug: 'cheques-postfechados', title: 'Cheques postfechados girados', description: 'Consulta los cheques postfechados girados.', enabled: false },
  { slug: 'buscar', title: 'Buscar comprobantes de egreso', description: 'Busca comprobantes de egreso por beneficiario, número o estado.', enabled: false },
  { slug: 'cambio-de-estado', title: 'Cambio de estado', description: 'Cambia el estado de los comprobantes de egreso.', enabled: false },
  { slug: 'cambio-tipo-registro', title: 'Cambio tipo de registro', description: 'Cambia el tipo de registro de los comprobantes de egreso.', enabled: false },
];

export const hrefSeccion = (slug) => `${BASE_PATH}/${slug}`;
export const getSeccion = (slug) => SECCIONES.find((s) => s.slug === slug);

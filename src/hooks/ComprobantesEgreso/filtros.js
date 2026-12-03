// Filtros de Pagos cuentas por pagar — lógica pura (sin React ni Date: la fecha de
// "hoy" la pasa quien llama), probada en __tests__/filtros.test.mjs.
import { ANIOS, CUENTAS, C_COSTOS, ESTADO_LABEL, SEDES } from './mockComprobantes.js';

export const FILTROS_INICIALES = {
  query: '',
  campoBusqueda: 'numero',
  estado: 'todos',
  anio: 'todos',
  sede: 'todos',
  cCosto: 'todos',
  idCuenta: 'todos',
  pagoElectronico: 'todos', // todos | si | no
  delDia: false,
};

const todos = (label) => ({ value: 'todos', label });
const opciones = (lista) => lista.map((v) => ({ value: v, label: v }));
export const ANIO_OPTIONS = [todos('Todos'), ...opciones(ANIOS)];
export const SEDE_OPTIONS = [todos('Todas'), ...opciones(SEDES)];
export const C_COSTO_OPTIONS = [todos('Todos'), ...opciones(C_COSTOS)];
export const CUENTA_OPTIONS = [todos('Todas'), ...opciones(CUENTAS)];
export const PAGO_ELECTRONICO_OPTIONS = [todos('Todos'), { value: 'si', label: 'Sí' }, { value: 'no', label: 'No' }];
export const ESTADO_FILTER_OPTIONS = [
  { value: 'todos', label: 'Todos' },
  ...Object.entries(ESTADO_LABEL).map(([value, label]) => ({ value, label })),
];

// Campos de la fila de búsqueda de la pantalla original: No., Tercero, Cheque y No. factura proveedor.
export const CAMPO_BUSQUEDA_OPTIONS = [
  { value: 'numero', label: 'Número' },
  { value: 'tercero', label: 'Tercero' },
  { value: 'noCheque', label: 'N° cheque' },
  { value: 'noFacProve', label: 'N° factura proveedor' },
  { value: 'concepto', label: 'Concepto' },
];

export const KEYS_AVANZADOS = ['anio', 'sede', 'cCosto', 'idCuenta', 'pagoElectronico', 'delDia'];

export function contarFiltrosAvanzados(f) {
  return KEYS_AVANZADOS.filter((k) => f[k] !== FILTROS_INICIALES[k]).length;
}

export function hayFiltrosActivos(f) {
  return Object.keys(FILTROS_INICIALES).some((k) => k !== 'campoBusqueda' && f[k] !== FILTROS_INICIALES[k]);
}

const normalizar = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

function textoDelCampo(c, campo) {
  switch (campo) {
    case 'tercero': return `${c.idTercero} ${c.razonSocial}`;
    case 'noCheque': return String(c.noCheque);
    case 'noFacProve': return c.facturas.map((x) => x.doc).join(' ');
    case 'concepto': return c.concepto;
    default: return c.numero;
  }
}

/**
 * @param {typeof import('./mockComprobantes.js').COMPROBANTES} lista
 * @param {typeof FILTROS_INICIALES} f
 * @param {string} hoy 'YYYY-MM-DD'
 * @param {string} [ignorar] clave de filtro a omitir (para los conteos de los chips)
 */
export function filtrarComprobantes(lista, f, hoy, ignorar) {
  const q = normalizar(f.query.trim());
  return lista.filter((c) => {
    if (q && !normalizar(textoDelCampo(c, f.campoBusqueda)).includes(q)) return false;
    if (ignorar !== 'estado' && f.estado !== 'todos' && c.estado !== f.estado) return false;
    if (f.anio !== 'todos' && !c.fecha.startsWith(f.anio)) return false;
    if (f.sede !== 'todos' && c.sede !== f.sede) return false;
    if (f.cCosto !== 'todos' && c.cCosto !== f.cCosto) return false;
    if (f.idCuenta !== 'todos' && c.ctaDesembolso !== f.idCuenta) return false;
    if (f.pagoElectronico !== 'todos' && c.pagoElectronico !== (f.pagoElectronico === 'si')) return false;
    if (f.delDia && c.fecha !== hoy) return false;
    return true;
  });
}

// Filtros del Catálogo de documentos por pagar — lógica pura (sin React ni Date:
// la fecha de "hoy" la pasa quien llama), probada en __tests__/filtros.test.mjs.
import { ANIOS, C_COSTOS, ESTADO_LABEL, SEDES } from './mockCatalogo.js';

export const FILTROS_INICIALES = {
  query: '',
  estado: 'todos',
  anio: 'todos',
  cCosto: 'todos',
  sede: 'todos',
  pagoElectronico: 'todos', // todos | si | no
  delDia: false,
};

const todos = (label) => ({ value: 'todos', label });
export const ANIO_OPTIONS = [todos('Todos'), ...ANIOS.map((a) => ({ value: a, label: a }))];
export const C_COSTO_OPTIONS = [todos('Todos'), ...C_COSTOS.map((c) => ({ value: c, label: c }))];
export const SEDE_OPTIONS = [todos('Todas'), ...SEDES.map((s) => ({ value: s, label: s }))];
export const PAGO_ELECTRONICO_OPTIONS = [
  todos('Todos'), { value: 'si', label: 'Sí' }, { value: 'no', label: 'No' },
];
export const ESTADO_FILTER_OPTIONS = [
  { value: 'todos', label: 'Todos' },
  ...Object.entries(ESTADO_LABEL).map(([value, label]) => ({ value, label })),
];

// Los que viven en el popover "Filtros" (la búsqueda y el estado están en la barra).
export const CAMPO_BUSQUEDA_OPTIONS = [
  { value: 'numero', label: 'Número' },
  { value: 'sede', label: 'Sede' },
  { value: 'idTercero', label: 'Id tercero' },
  { value: 'concepto', label: 'Concepto' },
];

export const KEYS_AVANZADOS = ['anio', 'cCosto', 'sede', 'pagoElectronico', 'delDia'];

export function contarFiltrosAvanzados(f) {
  return KEYS_AVANZADOS.filter((k) => f[k] !== FILTROS_INICIALES[k]).length;
}

// El estado (chips rápidos) y el campo de búsqueda no cuentan: son controles de la barra, no filtros a limpiar.
export function hayFiltrosActivos(f) {
  return Object.keys(FILTROS_INICIALES).some((k) => k !== 'campoBusqueda' && k !== 'estado' && f[k] !== FILTROS_INICIALES[k]);
}

const normalizar = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/**
 * @param {typeof import('./mockCatalogo.js').DOCUMENTOS} docs
 * @param {typeof FILTROS_INICIALES} f
 * @param {string} hoy 'YYYY-MM-DD'
 * @param {string} [ignorar] clave de filtro a omitir (para los conteos de los chips)
 */
export function filtrarDocumentos(docs, f, hoy, ignorar) {
  const q = normalizar(f.query.trim());
  const usa = (k) => k !== ignorar;
  return docs.filter((d) => {
    if (q) {
      const texto = normalizar(`${d.numero} ${d.idTercero} ${d.razonSocial} ${d.noDocumento} ${d.concepto}`);
      if (!texto.includes(q)) return false;
    }
    if (usa('estado') && f.estado !== 'todos' && d.estado !== f.estado) return false;
    if (f.anio !== 'todos' && !d.fecha.startsWith(f.anio)) return false;
    if (f.cCosto !== 'todos' && d.cCosto !== f.cCosto) return false;
    if (f.sede !== 'todos' && d.sede !== f.sede) return false;
    if (f.pagoElectronico !== 'todos' && d.pagoElectronico !== (f.pagoElectronico === 'si')) return false;
    if (f.delDia && d.fecha !== hoy) return false;
    return true;
  });
}

/** Solo un documento borrador o contabilizado puede estar vencido. */
export function estaVencido(d, hoy) {
  return d.vence < hoy && (d.estado === 'borrador' || d.estado === 'contabilizado');
}

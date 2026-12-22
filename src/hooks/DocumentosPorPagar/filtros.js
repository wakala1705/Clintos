// Filtros del Catálogo de documentos por pagar — lógica pura (sin React ni Date:
// la fecha de "hoy" la pasa quien llama), probada en __tests__/filtros.test.mjs.
import { ANIOS, C_COSTOS, ESTADO_LABEL, SEDES } from './mockCatalogo.js';
import { calcularTotales } from './calculos.js';
import { estadoPago } from './estadoPago.js';

export const FILTROS_INICIALES = {
  query: '',
  campoBusqueda: 'numero', // ver CAMPO_BUSQUEDA_OPTIONS
  estado: 'todos',
  vencidos: false, // "Solo vencidas" del popover "Filtros"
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

// "Buscar por" del buscador: la búsqueda mira solo el campo elegido (textoDelCampo). Por
// defecto, Número (lo más habitual, a pedido); "Todos los campos" va al final de la lista
// para buscar por proveedor o N° de su factura sin cambiar de campo.
const CAMPOS_BUSQUEDA = ['numero', 'noDocumento', 'tercero', 'sede', 'concepto'];
export const CAMPO_BUSQUEDA_OPTIONS = [
  { value: 'numero', label: 'Número' },
  { value: 'noDocumento', label: 'N° documento' },
  { value: 'tercero', label: 'Tercero' },
  { value: 'sede', label: 'Sede' },
  { value: 'concepto', label: 'Concepto' },
  { value: 'todos', label: 'Todos los campos' },
];

/** Texto en el que busca cada campo de "Buscar por" (Tercero: id o razón social; Todos: todos). */
export function textoDelCampo(d, campo) {
  switch (campo) {
    case 'todos': return CAMPOS_BUSQUEDA.map((c) => textoDelCampo(d, c)).join(' ');
    case 'noDocumento': return d.noDocumento ?? '';
    case 'tercero': return `${d.idTercero} ${d.razonSocial}`;
    case 'sede': return d.sede ?? '';
    case 'concepto': return d.concepto ?? '';
    default: return d.numero;
  }
}

// Los que viven en el popover "Filtros" (búsqueda y estado están en la barra).

export const KEYS_AVANZADOS = ['vencidos', 'anio', 'cCosto', 'sede', 'pagoElectronico', 'delDia'];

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
    if (q && !normalizar(textoDelCampo(d, f.campoBusqueda)).includes(q)) return false;
    if (usa('estado') && f.estado !== 'todos' && d.estado !== f.estado) return false;
    if (f.anio !== 'todos' && !d.fecha.startsWith(f.anio)) return false;
    if (f.cCosto !== 'todos' && d.cCosto !== f.cCosto) return false;
    if (f.sede !== 'todos' && d.sede !== f.sede) return false;
    if (f.pagoElectronico !== 'todos' && d.pagoElectronico !== (f.pagoElectronico === 'si')) return false;
    if (f.delDia && d.fecha !== hoy) return false;
    if (usa('vencidos') && f.vencidos && !estaVencido(d, hoy)) return false;
    return true;
  });
}

/** Solo un documento borrador o contabilizado puede estar vencido. */
// Una factura ya pagada (anticipos + pagos cubren el total) no está vencida: no se debe nada.
export function estaVencido(d, hoy) {
  return d.vence < hoy && (d.estado === 'borrador' || d.estado === 'contabilizado') && estadoPago(d).tipo !== 'pagado';
}

// ---------- Orden de la lista ----------
// `orden`: { campo: 'vence' | 'total', dir: 'asc' | 'desc' } o null (orden del catálogo, la
// más reciente primero). Cada columna arranca en el sentido útil: Vence, la más próxima
// primero; Total, la más grande primero. El segundo clic invierte y el tercero lo quita.
const PRIMER_SENTIDO = { vence: 'asc', total: 'desc' };

/** Orden tras pulsar el encabezado de `campo`. */
export function siguienteOrden(orden, campo) {
  const primero = PRIMER_SENTIDO[campo];
  if (orden?.campo !== campo) return { campo, dir: primero };
  if (orden.dir === primero) return { campo, dir: primero === 'asc' ? 'desc' : 'asc' };
  return null;
}

const VALOR_ORDEN = {
  vence: (d) => d.vence,
  total: (d) => calcularTotales(d.items).total,
};

/** Copia ordenada (estable: a igual valor conserva el orden del catálogo). Sin orden, la misma lista. */
export function ordenarDocumentos(docs, orden) {
  if (!orden) return docs;
  const valor = VALOR_ORDEN[orden.campo];
  const signo = orden.dir === 'asc' ? 1 : -1;
  return docs
    .map((d) => ({ d, v: valor(d) }))
    .sort((a, b) => (a.v < b.v ? -signo : a.v > b.v ? signo : 0))
    .map((x) => x.d);
}

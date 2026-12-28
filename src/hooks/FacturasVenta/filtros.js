// @ts-check
// Filtros de Facturas de venta (facturas y notas en la misma lista). Lógica pura.
import { diasEntre, formatFecha } from '../DocumentosPorPagar/formato.js';
import { saldoDe } from './calculos.js';

/** @typedef {import('./calculos.js').Documento} Documento */

/** @type {Record<Documento['tipo'], string>} */
export const TIPO_LABEL = { factura: 'Factura', notaCredito: 'Nota crédito', notaDebito: 'Nota débito' };

export const FILTROS_INICIALES = {
  query: '',
  campoBusqueda: 'numero',
  dian: 'todos', // todos | sinEnviar | validados
  desde: '',
  hasta: '',
  tipo: 'todos',
  radicacion: 'todos', // todos | si | no
  conSaldo: false,
};
/** @typedef {typeof FILTROS_INICIALES} Filtros */

export const DIAN_OPTIONS = [
  { value: 'todos', label: 'Todos' },
  { value: 'sinEnviar', label: 'Sin enviar a la DIAN' },
  { value: 'validados', label: 'Validados' },
];
export const TIPO_OPTIONS = [
  { value: 'todos', label: 'Todos' },
  { value: 'factura', label: 'Facturas' },
  { value: 'notaCredito', label: 'Notas crédito' },
  { value: 'notaDebito', label: 'Notas débito' },
];
export const RADICACION_OPTIONS = [
  { value: 'todos', label: 'Todas' },
  { value: 'si', label: 'Radicadas' },
  { value: 'no', label: 'Sin radicar' },
];
export const CAMPO_BUSQUEDA_OPTIONS = [
  { value: 'numero', label: 'Número' },
  { value: 'cliente', label: 'Cliente' },
  { value: 'cufe', label: 'CUFE' },
  { value: 'todos', label: 'Todos los campos' },
];

/** Validado por la DIAN = ya tiene CUFE (o CUDE, si es nota). @param {Documento} d */
export const estaValidado = (d) => Boolean(d.cufe);

/** @param {Documento} d @param {string} campo */
function textoDelCampo(d, campo) {
  // Una nota también se encuentra por el número de la factura que afecta.
  const numero = `${d.numero} ${d.facturaRef ?? ''}`;
  const cliente = `${d.idTercero} ${d.razonSocial}`;
  if (campo === 'cliente') return cliente;
  if (campo === 'cufe') return d.cufe ?? '';
  if (campo === 'todos') return `${numero} ${cliente} ${d.cufe ?? ''}`;
  return numero;
}

/** @param {string} s */
const normalizar = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const KEYS_POPOVER = /** @type {const} */ (['tipo', 'radicacion', 'conSaldo']);

/** Los del popover "Filtros"; el rango de fechas cuenta como uno solo. @param {Filtros} f */
export function contarFiltrosPopover(f) {
  const conFechas = f.desde || f.hasta ? 1 : 0;
  return conFechas + KEYS_POPOVER.filter((k) => f[k] !== FILTROS_INICIALES[k]).length;
}

/** Los chips y el campo de búsqueda no cuentan: son controles de la barra. @param {Filtros} f */
export function hayFiltrosActivos(f) {
  return Boolean(f.query) || contarFiltrosPopover(f) > 0;
}

/**
 * @param {Documento[]} docs @param {Filtros} f
 * @param {'dian'} [ignorar] filtro a omitir (para los conteos de los chips)
 */
export function filtrarDocumentos(docs, f, ignorar) {
  const q = normalizar(f.query.trim());
  return docs.filter((d) => {
    if (q && !normalizar(textoDelCampo(d, f.campoBusqueda)).includes(q)) return false;
    if (ignorar !== 'dian' && f.dian !== 'todos' && estaValidado(d) !== (f.dian === 'validados')) return false;
    if (f.desde && d.fecha < f.desde) return false;
    if (f.hasta && d.fecha > f.hasta) return false;
    if (f.tipo !== 'todos' && d.tipo !== f.tipo) return false;
    // Las notas no se radican ni tienen saldo: esos dos filtros solo dejan facturas.
    if (f.radicacion !== 'todos' && (d.tipo !== 'factura' || Boolean(d.radicacion) !== (f.radicacion === 'si'))) return false;
    if (f.conSaldo && !((saldoDe(d, docs)?.saldo ?? 0) > 0)) return false;
    return true;
  });
}

/** Conteo de cada chip, respetando el resto de filtros. @param {Documento[]} docs @param {Filtros} f */
export function contarPorDian(docs, f) {
  const base = filtrarDocumentos(docs, f, 'dian');
  const validados = base.filter(estaValidado).length;
  return { todos: base.length, validados, sinEnviar: base.length - validados };
}

/**
 * Posición y vecinos de un documento en la lista filtrada; null si no está en ella.
 * @param {Documento[]} docs @param {string} numero
 */
export function vecinos(docs, numero) {
  const i = docs.findIndex((d) => d.numero === numero);
  if (i < 0) return null;
  return {
    posicion: i + 1, total: docs.length, anterior: docs[i - 1]?.numero ?? null, siguiente: docs[i + 1]?.numero ?? null,
  };
}

/** Antigüedad: "hoy", "hace 1 día", "hace 4 días". @param {string} fecha @param {string} hoy */
export function haceCuanto(fecha, hoy) {
  const n = diasEntre(fecha, hoy);
  if (n <= 0) return 'hoy';
  return n === 1 ? 'hace 1 día' : `hace ${n} días`;
}

/**
 * Filtros del popover aplicados, para mostrarlos bajo la barra. `quitar`: cambio que los limpia.
 * @param {Filtros} f @returns {{ key: string, label: string, quitar: Partial<Filtros> }[]}
 */
export function filtrosActivos(f) {
  const chips = [];
  if (f.desde || f.hasta) {
    const label = f.desde && f.hasta
      ? `${formatFecha(f.desde)} – ${formatFecha(f.hasta)}`
      : f.desde ? `Desde ${formatFecha(f.desde)}` : `Hasta ${formatFecha(f.hasta)}`;
    chips.push({ key: 'fechas', label, quitar: { desde: '', hasta: '' } });
  }
  if (f.tipo !== 'todos') {
    chips.push({ key: 'tipo', label: TIPO_OPTIONS.find((o) => o.value === f.tipo)?.label ?? f.tipo, quitar: { tipo: 'todos' } });
  }
  if (f.radicacion !== 'todos') {
    chips.push({ key: 'radicacion', label: RADICACION_OPTIONS.find((o) => o.value === f.radicacion)?.label ?? f.radicacion, quitar: { radicacion: 'todos' } });
  }
  if (f.conSaldo) chips.push({ key: 'conSaldo', label: 'Solo con saldo', quitar: { conSaldo: false } });
  return chips;
}

// @ts-check
// Orden de la lista por encabezado (Fecha, Total, Saldo). Mismo ciclo que Documentos por pagar:
// el primer clic pone el sentido más útil, el segundo lo invierte y el tercero lo quita.
import { saldoDe, valorConSigno } from './calculos.js';

/** @typedef {import('./calculos.js').Documento} Documento */
/** @typedef {'fecha' | 'total' | 'saldo'} Campo */
/** @typedef {{ campo: Campo, dir: 'asc' | 'desc' } | null} Orden */

// Fecha: la más antigua primero (la lista ya viene de la más reciente); valores: el mayor primero.
/** @type {Record<Campo, 'asc' | 'desc'>} */
const PRIMER_SENTIDO = { fecha: 'asc', total: 'desc', saldo: 'desc' };

/** @param {Orden} orden @param {Campo} campo @returns {Orden} */
export function siguienteOrden(orden, campo) {
  const primero = PRIMER_SENTIDO[campo];
  if (orden?.campo !== campo) return { campo, dir: primero };
  if (orden.dir === primero) return { campo, dir: primero === 'asc' ? 'desc' : 'asc' };
  return null;
}

/**
 * Copia ordenada (estable). Las notas no tienen saldo: al ordenar por él van siempre al final.
 * @param {Documento[]} docs @param {Orden} orden @param {Documento[]} todos
 */
export function ordenarDocumentos(docs, orden, todos) {
  if (!orden) return docs;
  /** @param {Documento} d */
  const valor = (d) => {
    if (orden.campo === 'fecha') return d.fecha;
    if (orden.campo === 'total') return valorConSigno(d);
    return saldoDe(d, todos)?.saldo ?? null;
  };
  const signo = orden.dir === 'asc' ? 1 : -1;
  return docs
    .map((d) => ({ d, v: valor(d) }))
    .sort((a, b) => {
      if (a.v === b.v) return 0;
      if (a.v === null) return 1;
      if (b.v === null) return -1;
      return a.v < b.v ? -signo : signo;
    })
    .map((x) => x.d);
}

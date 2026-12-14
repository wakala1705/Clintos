// @ts-check

// Columnas opcionales de la lista de comprobantes (menú ⚙ "Configuración de vista").
// Número, Fecha, Tercero, Concepto, Total, Estado y Acciones son fijas: sin ellas la
// fila no se entiende. Cia / Sede / C. costo no son columnas: son la línea secundaria
// bajo el número. Fecha de pago es la línea secundaria bajo la fecha (solo si difiere).
// Sin React ni Date, para poder probarlo con node --test.

/** @typedef {'cia' | 'sede' | 'cCosto' | 'fechaPago' | 'desembolso' | 'controlCP'} ColumnaId */
/** @typedef {Record<ColumnaId, boolean>} ColumnasVisibles */

/** @type {{ id: ColumnaId, label: string }[]} */
export const COLUMNAS_OPCIONALES = [
  { id: 'cia', label: 'Cia' },
  { id: 'sede', label: 'Sede' },
  { id: 'cCosto', label: 'C. costo' },
  { id: 'fechaPago', label: 'Fecha de pago' },
  { id: 'desembolso', label: 'Desembolso' },
  { id: 'controlCP', label: 'Control CP' },
];

/** @type {ColumnasVisibles} */
export const COLUMNAS_DEFAULT = Object.freeze({
  cia: false,
  sede: false,
  cCosto: true,
  fechaPago: true,
  desembolso: true,
  controlCP: false,
});

/**
 * Lee lo guardado en localStorage. Cualquier valor inválido o ausente cae al default
 * de esa columna; claves desconocidas se ignoran.
 * @param {string | null} raw
 * @returns {ColumnasVisibles}
 */
export function parseColumnas(raw) {
  /** @type {Record<string, unknown>} */
  let guardado = {};
  try {
    const v = raw ? JSON.parse(raw) : null;
    if (v && typeof v === 'object' && !Array.isArray(v)) guardado = v;
  } catch {
    // JSON corrupto: se usan los defaults.
  }
  const out = { ...COLUMNAS_DEFAULT };
  for (const { id } of COLUMNAS_OPCIONALES) {
    if (typeof guardado[id] === 'boolean') out[id] = /** @type {boolean} */ (guardado[id]);
  }
  return out;
}

/**
 * @param {ColumnasVisibles} visibles
 * @param {ColumnaId} id
 * @returns {ColumnasVisibles}
 */
export function toggleColumna(visibles, id) {
  return { ...visibles, [id]: !visibles[id] };
}

/**
 * Línea secundaria bajo el número: "Cia 01 · Sede 01 · C. costo 111801", solo con las
 * partes visibles. '' si no hay ninguna.
 * @param {{ cia?: string, sede?: string, cCosto?: string }} c
 * @param {ColumnasVisibles} visibles
 */
export function lineaUbicacion(c, visibles) {
  return [
    visibles.cia && c.cia ? `Cia ${c.cia}` : null,
    visibles.sede && c.sede ? `Sede ${c.sede}` : null,
    visibles.cCosto && c.cCosto ? `C. costo ${c.cCosto}` : null,
  ].filter(Boolean).join(' · ');
}

/**
 * La fecha de pago solo se muestra cuando aporta algo: visible y distinta de la fecha.
 * @param {{ fecha?: string, fechaPago?: string }} c
 * @param {ColumnasVisibles} visibles
 */
export function mostrarFechaPago(c, visibles) {
  return Boolean(visibles.fechaPago && c.fechaPago && c.fechaPago !== c.fecha);
}

/**
 * Un cheque 0 / vacío significa "sin cheque": no es un número real.
 * @param {string | number | null | undefined} noCheque
 */
export function tieneCheque(noCheque) {
  return noCheque != null && String(noCheque).trim() !== '' && Number(noCheque) !== 0;
}

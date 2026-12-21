// @ts-check

// Columnas opcionales del catálogo de documentos (menú ⚙ "Configuración de vista").
// Fijas: Número (con tipo · N° documento debajo), Tercero, Concepto, Fecha, Vence,
// Estado, Total y Acciones. Cia / Sede / C. costo salen igual en casi todas las filas:
// van ocultas por defecto. Tipo de documento se ve por defecto (con ella, bajo el
// número queda solo el N° del documento).
// Sin React ni Date, para poder probarlo con node --test.

/** @typedef {'cia' | 'sede' | 'cCosto' | 'tipoDoc'} ColumnaId */
/** @typedef {Record<ColumnaId, boolean>} ColumnasVisibles */

/** @type {{ id: ColumnaId, label: string }[]} */
export const COLUMNAS_OPCIONALES = [
  { id: 'cia', label: 'Compañía' },
  { id: 'sede', label: 'Sede' },
  { id: 'cCosto', label: 'Centro de costo' },
  { id: 'tipoDoc', label: 'Tipo de documento' },
];

/** @type {ColumnasVisibles} */
export const COLUMNAS_DEFAULT = Object.freeze({
  cia: false,
  sede: false,
  cCosto: false,
  tipoDoc: true,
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

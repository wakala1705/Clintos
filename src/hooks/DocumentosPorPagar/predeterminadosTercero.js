// Valores que el reporte de la DIAN no trae y una factura necesita (sede, centro de costo,
// concepto, cuenta y código de gasto), predeterminados por proveedor (NIT). Mock: con backend
// salen de la ficha del tercero. Un proveedor sin entrada usa los valores del lote que se
// eligen en el modal de importar (ver importarDian.js). Valores de los catálogos existentes.
// Probado en __tests__/predeterminadosTercero.test.mjs.

const BASE = { idSede: '01', cCosto: '01', cuenta: '900049238PLUSCO' };

export const PREDETERMINADOS_TERCERO = {
  // DISTRACOM S.A. (combustible)
  811009788: { ...BASE, concepto: 'Diversos Administrativos', codGasto: '1053503' },
  // F2X S.A.S. (peajes)
  900219834: { ...BASE, concepto: 'Diversos Administrativos', codGasto: '1053503' },
  // COOPERATIVA LECHERA DE CORDOBA
  800217250: { ...BASE, concepto: 'Compra de insumos médicos', codGasto: '1010201' },
};

/** Predeterminados del proveedor, o null si no tiene. @param {string} nit */
export const predeterminadosDe = (nit) => PREDETERMINADOS_TERCERO[String(nit ?? '').trim()] ?? null;

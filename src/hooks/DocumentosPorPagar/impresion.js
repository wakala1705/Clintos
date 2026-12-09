// Rango de impresión de documentos por pagar — lógica pura (sin React). Misma ventana
// "Impresión" que Comprobantes de egreso: pide un número inicial y uno final e imprime
// todos los documentos imprimibles del rango.

export const soloDigitos = (s) => String(s ?? '').replace(/\D/g, '');

/** '0100075945' → 100075945 (el número comparable del documento). */
export const numeroDe = (d) => Number(soloDigitos(d.numero));

/** Imprimible: con al menos un ítem y no anulado. */
export const esImprimible = (d) => d.estado !== 'anulado' && d.items.length > 0;

/** Documentos imprimibles cuyo número está entre `inicial` y `final` (inclusive), de menor a mayor. */
export function documentosEnRango(documentos, inicial, final) {
  const i = Number(soloDigitos(inicial));
  const f = Number(soloDigitos(final));
  return documentos
    .filter((d) => {
      const n = numeroDe(d);
      return esImprimible(d) && n >= i && n <= f;
    })
    .sort((a, b) => numeroDe(a) - numeroDe(b));
}

/** @returns {Record<string, string>} mensaje por campo con error (vacío = válido) */
export function validarRango(documentos, inicial, final) {
  const e = {};
  const i = soloDigitos(inicial);
  const f = soloDigitos(final);
  if (!i) e.inicial = 'Ingresa el número inicial.';
  if (!f) e.final = 'Ingresa el número final.';
  if (i && f) {
    if (Number(i) > Number(f)) e.final = 'El número final no puede ser menor que el inicial.';
    else if (documentosEnRango(documentos, i, f).length === 0) e.rango = 'No hay documentos para imprimir en ese rango.';
  }
  return e;
}

/** Estado tras imprimir: un borrador pasa a "impreso"; el resto queda igual (mismo objeto). */
export function imprimirDocumento(documento) {
  return documento.estado === 'borrador' ? { ...documento, estado: 'impreso' } : documento;
}

// Impresión de documentos por pagar — lógica pura (sin React). Imprimir va directo al
// diálogo del sistema (una factura o las marcadas); no hay rango por número.

export const soloDigitos = (s) => String(s ?? '').replace(/\D/g, '');

/** '0100075945' → 100075945 (el número comparable del documento). */
export const numeroDe = (d) => Number(soloDigitos(d.numero));

/** Imprimible: con al menos un ítem. */
export const esImprimible = (d) => d.items.length > 0;

/** Contabilizar: un borrador pasa a "contabilizado"; el resto queda igual (mismo objeto). */
export function contabilizarDocumento(documento) {
  return documento.estado === 'borrador' ? { ...documento, estado: 'contabilizado' } : documento;
}

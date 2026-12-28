// Columnas opcionales de la lista (menú "Configuración de vista"), ocultas por defecto.
// Fijas: Documento, Cliente, Fecha, DIAN, Radicación, Total y Saldo.
export const COLUMNAS_OPCIONALES = [
  { id: 'neto', label: 'Neto' },
  { id: 'iva', label: 'IVA' },
  { id: 'retenciones', label: 'Retenciones' },
  { id: 'pagado', label: 'Pagado' },
  { id: 'cajero', label: 'Cajero' },
  { id: 'vendedor', label: 'Vendedor' },
  { id: 'grupo', label: 'Grupo' },
  { id: 'estado', label: 'Estado' },
];

export const COLUMNAS_DEFAULT = Object.freeze(Object.fromEntries(COLUMNAS_OPCIONALES.map((c) => [c.id, false])));

/** Lee lo guardado en localStorage; lo inválido o ausente cae al default. */
export function parseColumnas(raw) {
  let guardado = null;
  try {
    guardado = JSON.parse(raw);
  } catch {
    // JSON corrupto: se usan los defaults.
  }
  return Object.fromEntries(COLUMNAS_OPCIONALES.map(({ id }) => [id, guardado?.[id] === true]));
}

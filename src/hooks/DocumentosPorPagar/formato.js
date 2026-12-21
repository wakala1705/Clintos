// Formato de presentación del catálogo de documentos por pagar.

export function formatMoneda(value) {
  return value.toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** 'YYYY-MM-DD' → 'DD/MM/AAAA' (sin pasar por Date: evita corrimientos de zona horaria). */
export function formatFecha(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

/** Días de `desde` a `hasta` ('YYYY-MM-DD'); negativo si `hasta` es anterior. Vía UTC: sin horario de verano. */
export function diasEntre(desde, hasta) {
  const utc = (iso) => {
    const [y, m, d] = iso.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((utc(hasta) - utc(desde)) / 86400000);
}

/** 'YYYY-MM-DD' + n días → 'YYYY-MM-DD' (vía UTC: sin horario de verano). */
export function sumarDias(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/**
 * Vencimiento relativo a hoy, para la línea bajo la fecha de "Vence":
 * "Vence hoy", "Vence mañana", "En 17 días", "Venció ayer", "Vencida hace 4 días".
 * '' sin fecha.
 */
export function venceRelativo(vence, hoy) {
  if (!vence || !hoy) return '';
  const n = diasEntre(hoy, vence);
  if (n === 0) return 'Vence hoy';
  if (n === 1) return 'Vence mañana';
  if (n > 1) return `En ${n} días`;
  if (n === -1) return 'Venció ayer';
  return `Vencida hace ${-n} días`;
}

/** Fecha local de hoy como 'YYYY-MM-DD' (se llama una sola vez al montar, no en cada render). */
export function hoyISO() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

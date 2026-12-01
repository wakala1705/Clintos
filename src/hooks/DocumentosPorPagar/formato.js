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

/** Fecha local de hoy como 'YYYY-MM-DD' (se llama una sola vez al montar, no en cada render). */
export function hoyISO() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// Lógica pura de "GenTxt" (Configuración → Sistemas → Seguridad). La pantalla
// original no explicaba qué hace "Procesar": aquí une las líneas del texto 1
// con el texto 2 como separador (p. ej. una lista de códigos en una sola línea
// para pegarla en una consulta). Sin React.

/**
 * Error antes de procesar, o '' si se puede.
 * @param {string} texto1
 */
export function errorGenTxt(texto1) {
  return lineasDe(texto1).length === 0 ? 'Escribe al menos una línea en el texto 1.' : '';
}

/** Líneas no vacías, sin espacios en los extremos. */
export function lineasDe(texto) {
  return String(texto ?? '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
}

/**
 * Une las líneas del texto 1 con el texto 2 (tal cual, sin recortarlo).
 * @param {string} texto1
 * @param {string} texto2
 */
export function generarTexto(texto1, texto2) {
  return lineasDe(texto1).join(String(texto2 ?? ''));
}

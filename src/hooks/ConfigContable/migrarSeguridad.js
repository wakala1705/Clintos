// Lógica pura de "Migrar seguridad" (Configuración → Sistemas → Seguridad).
// Sin React, timers ni `new Date()`.

/** Tipos de migración que ofrece la pantalla. */
export const MIGRACIONES = {
  seguridad: { id: 'seguridad', label: 'Migrar seguridad a Agilizo', plural: 'usuarios con su seguridad' },
  usuarios: { id: 'usuarios', label: 'Migrar usuarios', plural: 'usuarios' },
};

/**
 * Error de la clave de acceso antes de enviarla, o '' si se puede validar.
 * @param {string} clave
 */
export function errorClave(clave) {
  return String(clave ?? '').trim() ? '' : 'Escribe la clave de acceso.';
}

/**
 * Texto del resultado de una migración terminada.
 * @param {'seguridad' | 'usuarios'} tipo
 * @param {number} total
 */
export function resumenMigracion(tipo, total) {
  const { plural } = MIGRACIONES[tipo];
  return total === 0
    ? 'No había usuarios para migrar.'
    : `Migración completada: ${total} ${plural}.`;
}

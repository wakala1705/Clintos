import { useSyncExternalStore } from 'react';
import { anticiposStore } from './anticiposStore.js';

/**
 * Registros de anticipos compartidos (ver anticiposStore.js). En el servidor y en la
 * hidratación devuelve los de ejemplo; después, los guardados en la sesión.
 */
export function useRegistrosAnticipos() {
  return useSyncExternalStore(anticiposStore.suscribir, anticiposStore.instantanea, anticiposStore.semilla);
}

/** @param {(rs: import('./anticipos.js').RegistroAnticipo[]) => import('./anticipos.js').RegistroAnticipo[]} cambiar */
export const actualizarRegistrosAnticipos = (cambiar) => anticiposStore.actualizar(cambiar);

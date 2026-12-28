import { useSyncExternalStore } from 'react';
import { comprobantesStore } from './comprobantesStore.js';

/** Comprobantes de egreso compartidos. En el servidor y en la hidratación, los de ejemplo. */
export function useComprobantes() {
  return useSyncExternalStore(comprobantesStore.suscribir, comprobantesStore.instantanea, comprobantesStore.semilla);
}

/** @param {(comprobantes: object[]) => object[]} cambiar */
export const actualizarComprobantes = (cambiar) => comprobantesStore.actualizar(cambiar);

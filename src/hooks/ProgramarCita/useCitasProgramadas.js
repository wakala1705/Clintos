'use client';

import { useSyncExternalStore } from 'react';
import { store } from '@/hooks/Multiagendamiento/programacionesStore';

// En el servidor no hay sessionStorage: snapshot vacío y estable.
const VACIO = Object.freeze({ secuencia: 0, programaciones: {}, citas: {}, claves: {} });

// Contenido del store de Multiagendamiento; re-renderiza al crear o borrar
// programaciones (y tras F5, porque el store se carga de sessionStorage).
export function useCitasProgramadas() {
  return useSyncExternalStore(store.suscribir, store.instantanea, () => VACIO);
}

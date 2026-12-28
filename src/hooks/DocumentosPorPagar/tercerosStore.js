// Terceros creados durante la sesión (hoy: al importar el reporte de la DIAN, que trae
// proveedores que no están en el catálogo). SIMULA el backend: con API, registrar un tercero
// es un POST y buscarlo, un GET. Solo guarda id + razón social: los datos tributarios los
// completa nuevoDocumento.js con los valores por defecto (este módulo no lo importa, para no
// crear un ciclo). Con espejo en sessionStorage, como las facturas: si no, al recargar quedarían
// facturas de un tercero que ya no existe. Probado en __tests__/tercerosStore.test.mjs.
import { crearSessionStore, storageSeguro } from '../SessionStore/crearSessionStore.js';

/** @type {Array<{ id: string, razonSocial: string }>} */
const SIN_TERCEROS = [];
const store = crearSessionStore({ clave: 'dpp-terceros', semilla: SIN_TERCEROS, storage: storageSeguro() });

/** Terceros creados en la sesión, en el orden en que se crearon. */
export const tercerosCreados = () => store.instantanea();

/**
 * Agrega los que no estén ya creados (por id, sin espacios alrededor). Devuelve cuántos agregó.
 * @param {Array<{ id: string, razonSocial: string }>} lista
 */
export function registrarTerceros(lista) {
  const ids = new Set(tercerosCreados().map((t) => t.id));
  const nuevos = [];
  for (const t of lista) {
    const id = String(t.id ?? '').trim();
    if (!id || ids.has(id)) continue;
    ids.add(id);
    nuevos.push({ id, razonSocial: String(t.razonSocial ?? '').trim() });
  }
  if (nuevos.length) store.actualizar((creados) => [...creados, ...nuevos]);
  return nuevos.length;
}

/** Solo para tests: vuelve a la lista vacía. */
export function reiniciarTercerosCreados() {
  store.actualizar(() => []);
}

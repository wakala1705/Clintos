// Terceros creados durante la sesión (hoy: al importar el reporte de la DIAN, que trae
// proveedores que no están en el catálogo). SIMULA el backend: con API, registrar un tercero
// es un POST y buscarlo, un GET. Solo guarda id + razón social: los datos tributarios los
// completa nuevoDocumento.js con los valores por defecto (este módulo no lo importa, para no
// crear un ciclo). Inmutable: cada escritura reemplaza la lista. En memoria, como los
// documentos creados en la sesión (al recargar se pierden ambos).
// Probado en __tests__/tercerosStore.test.mjs.

/** @type {Array<{ id: string, razonSocial: string }>} */
let creados = [];

/** Terceros creados en la sesión, en el orden en que se crearon. */
export const tercerosCreados = () => creados;

/**
 * Agrega los que no estén ya creados (por id, sin espacios alrededor). Devuelve cuántos agregó.
 * @param {Array<{ id: string, razonSocial: string }>} lista
 */
export function registrarTerceros(lista) {
  const ids = new Set(creados.map((t) => t.id));
  const nuevos = [];
  for (const t of lista) {
    const id = String(t.id ?? '').trim();
    if (!id || ids.has(id)) continue;
    ids.add(id);
    nuevos.push({ id, razonSocial: String(t.razonSocial ?? '').trim() });
  }
  if (nuevos.length) creados = [...creados, ...nuevos];
  return nuevos.length;
}

/** Solo para tests: vuelve a la lista vacía. */
export function reiniciarTercerosCreados() {
  creados = [];
}

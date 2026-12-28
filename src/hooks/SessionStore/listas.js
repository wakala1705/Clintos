// Cambios inmutables sobre las listas de los almacenes. Probado en __tests__/sessionStore.test.mjs.

/**
 * Reemplaza, en su lugar, los elementos con el mismo `numero` que alguno de `cambiados`.
 * Los que no están en la lista se ignoran; si no coincide ninguno devuelve la misma lista.
 * @template {{ numero: string }} T
 * @param {T[]} lista
 * @param {T[]} cambiados
 * @returns {T[]}
 */
export function reemplazarPorNumero(lista, cambiados) {
  const porNumero = new Map(cambiados.map((x) => [x.numero, x]));
  if (!lista.some((x) => porNumero.has(x.numero))) return lista;
  return lista.map((x) => porNumero.get(x.numero) ?? x);
}

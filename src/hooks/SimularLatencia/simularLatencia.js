// @ts-check
// Demora simulada de una llamada al servidor, mientras no hay backend. Las funciones
// "servicio" (crearAnticipo, crearDocumento…) envuelven su resultado con esto: cuando llegue
// la API real, se reemplaza esa función por el fetch y la UI (que ya espera una promesa,
// muestra "Guardando…" y maneja el error) no cambia.

/** Latencia por defecto: lo bastante larga para ver el estado "Guardando…". */
export const LATENCIA_MS = 700;

/**
 * Resuelve con `valor` (o con lo que devuelva, si es una función) tras `ms` milisegundos.
 * Si la función lanza, la promesa se rechaza con ese error (como un 4xx/5xx del servidor).
 * @template T
 * @param {T | (() => T)} valor
 * @param {number} [ms]
 * @returns {Promise<T>}
 */
export function simularLatencia(valor, ms = LATENCIA_MS) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        resolve(typeof valor === 'function' ? /** @type {() => T} */ (valor)() : valor);
      } catch (e) {
        reject(e);
      }
    }, ms);
  });
}

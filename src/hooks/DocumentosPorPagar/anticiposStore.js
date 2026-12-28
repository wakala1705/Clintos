// Almacén compartido de los registros de anticipos (CE que los entregan y DP que los
// aplican). SIMULA el backend: la pantalla Anticipos (crear, editar, anular), el wizard de
// comprobante de egreso (saldo del tercero) y Documentos por pagar (aplicar anticipos) leen
// y escriben aquí, así un cambio en una se ve en las otras (ver SessionStore/crearSessionStore.js).
// Sin React: el hook está en useRegistrosAnticipos.js. Probado en __tests__/anticipos.test.mjs.
import { crearSessionStore, storageSeguro } from '../SessionStore/crearSessionStore.js';
import { REGISTROS_ANTICIPOS } from './anticipos.js';

/**
 * @typedef {import('./anticipos.js').RegistroAnticipo} RegistroAnticipo
 * @param {{ getItem: (k: string) => string | null, setItem: (k: string, v: string) => void } | null} [storage]
 * @param {RegistroAnticipo[]} [semilla] Registros con que arranca (los de ejemplo).
 */
export const crearAnticiposStore = (storage = null, semilla = REGISTROS_ANTICIPOS) => (
  crearSessionStore({ clave: 'dpp-anticipos', semilla, storage })
);

/** Singleton de la app; en el servidor no hay sessionStorage y queda en memoria. */
export const anticiposStore = crearAnticiposStore(storageSeguro());

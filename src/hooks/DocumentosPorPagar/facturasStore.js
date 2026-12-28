// Almacén compartido de las facturas por pagar. SIMULA el backend: Catálogo, Implementación y
// Comprobantes de egreso leen la misma lista (ver SessionStore/crearSessionStore.js). No guarda los
// pagos de los comprobantes: se derivan (ContabilidadPagos/pagosFacturas.js). Sin React: el hook
// está en useFacturas.js.
import { crearSessionStore, storageSeguro } from '../SessionStore/crearSessionStore.js';
import { DOCUMENTOS } from './mockCatalogo.js';

/** Valor de `pantalla` en las facturas creadas o importadas en Implementación. */
export const PANTALLA_IMPLEMENTACION = 'implementacion';

/** Las facturas de una pantalla; sin `pantalla`, las del Catálogo (no llevan el campo). */
export const facturasDePantalla = (facturas, pantalla) => facturas.filter((d) => d.pantalla === pantalla);

export const facturasStore = crearSessionStore({ clave: 'dpp-facturas', semilla: DOCUMENTOS, storage: storageSeguro() });

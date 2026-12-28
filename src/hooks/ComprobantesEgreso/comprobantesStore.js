// Almacén compartido de los comprobantes de egreso. SIMULA el backend: los contabilizados son los
// pagos que ve Documentos por pagar (ver SessionStore/crearSessionStore.js y
// ContabilidadPagos/pagosFacturas.js). Sin React: el hook está en useComprobantes.js.
import { crearSessionStore, storageSeguro } from '../SessionStore/crearSessionStore.js';
import { COMPROBANTES } from './mockComprobantes.js';

export const comprobantesStore = crearSessionStore({ clave: 'ce-comprobantes', semilla: COMPROBANTES, storage: storageSeguro() });

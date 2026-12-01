// Única puerta de la UI a las correcciones del sistema. Todo async y con un store
// en memoria que se reemplaza (nunca se muta), como configContableService: para
// conectar la API real basta reimplementar este archivo.
import { AUTORIZACIONES_SEED } from './mockConfigContable';

let autorizaciones = AUTORIZACIONES_SEED;

export const correccionesService = {
  listarAutorizaciones: async () => autorizaciones,

  // Corrección "Permitir imprimir más autorizaciones". Es idempotente: si ya
  // estaba permitida lo informa en `yaPermitida` en vez de fallar.
  permitirImprimirMas: async (noAutorizacion) => {
    const autorizacion = autorizaciones.find((a) => a.noAutorizacion === noAutorizacion);
    if (!autorizacion) throw new Error(`La autorización ${noAutorizacion} no existe.`);
    autorizaciones = autorizaciones.map((a) => (a === autorizacion ? { ...a, permiteMasImpresiones: true } : a));
    return { noAutorizacion, yaPermitida: autorizacion.permiteMasImpresiones, momento: new Date() };
  },
};

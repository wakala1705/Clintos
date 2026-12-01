// Única puerta de la UI a la ficha de datos del propietario. Todo async y con un
// store en memoria que se reemplaza (nunca se muta), como configContableService:
// para conectar la API real basta reimplementar este archivo.
import { DATOS_PROPIETARIO_SEED } from './mockConfigContable';
import { CAMPOS_EDITABLES } from './datosPropietario.js';

let datos = DATOS_PROPIETARIO_SEED;

export const datosPropietarioService = {
  obtener: async () => datos,
  // Solo guarda los campos editables (nit/razón social/ciudad no se tocan).
  guardar: async (nuevos) => {
    const editables = Object.fromEntries(CAMPOS_EDITABLES.map((k) => [k, String(nuevos[k] ?? '').trim()]));
    datos = { ...datos, ...editables };
    return datos;
  },
};

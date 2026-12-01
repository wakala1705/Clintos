// Única puerta de la UI al registro de licencia. Todo async y con un store en
// memoria que se reemplaza (nunca se muta), como configContableService: para
// conectar la API real (que validaría la licencia) basta reimplementar este archivo.
import { LICENCIA_SEED } from './mockConfigContable';
import { CAMPOS_LICENCIA } from './licencia.js';

let licencia = LICENCIA_SEED;

export const licenciaService = {
  obtener: async () => licencia,
  guardar: async (nueva) => {
    licencia = Object.fromEntries(CAMPOS_LICENCIA.map((k) => [k, String(nueva[k] ?? '').trim()]));
    return licencia;
  },
};

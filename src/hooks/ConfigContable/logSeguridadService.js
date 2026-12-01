// Única puerta de la UI al log de seguridad. Solo lectura (el log lo escribe el
// sistema, no el usuario): para conectar la API real basta reimplementar esto.
import { LOG_SEGURIDAD_SEED } from './mockConfigContable';

export const logSeguridadService = {
  listar: async () => LOG_SEGURIDAD_SEED,
};

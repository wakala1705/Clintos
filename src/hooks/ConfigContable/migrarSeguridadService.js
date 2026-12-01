// Única puerta de la UI a la migración de seguridad. Hoy simula el proceso con
// los usuarios del catálogo y una clave de demostración; con backend, la clave
// se valida en el servidor y la migración corre allí (basta reimplementar esto).
import { configContableService } from './configContableService';

const CLAVE_DEMO = 'AGILIZO';
const PAUSA_MS = 120;
const esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const migrarSeguridadService = {
  /** @returns {Promise<boolean>} */
  validarClave: async (clave) => String(clave).trim() === CLAVE_DEMO,

  /**
   * Recorre los usuarios avisando cada uno por `onUsuario`; se detiene si
   * `debeParar()` devuelve true. Devuelve cuántos migró.
   * @param {'seguridad' | 'usuarios'} _tipo
   * @param {(usuario: string) => void} onUsuario
   * @param {() => boolean} debeParar
   */
  migrar: async (_tipo, onUsuario, debeParar) => {
    const usuarios = await configContableService.listar('usuarios');
    let hechos = 0;
    for (const u of usuarios) {
      if (debeParar()) break;
      onUsuario(u.usuario);
      await esperar(PAUSA_MS);
      hechos += 1;
    }
    return hechos;
  },
};

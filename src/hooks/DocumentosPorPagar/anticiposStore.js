// Almacén compartido de los registros de anticipos (CE que los entregan y DP que los
// aplican). SIMULA el backend: la pantalla Anticipos (crear, editar, anular), el wizard de
// comprobante de egreso (saldo del tercero) y Documentos por pagar (aplicar anticipos) leen
// y escriben aquí, así un cambio en una se ve en las otras. Inmutable: cada escritura
// reemplaza la lista. El espejo en sessionStorage la mantiene al navegar y al recargar.
// Sin React: el hook está en useRegistrosAnticipos.js. Probado en __tests__/anticiposStore.test.mjs.
import { REGISTROS_ANTICIPOS } from './anticipos.js';

const CLAVE_STORAGE = 'dpp-anticipos';

/**
 * @typedef {import('./anticipos.js').RegistroAnticipo} RegistroAnticipo
 * @param {{ getItem: (k: string) => string | null, setItem: (k: string, v: string) => void } | null} [storage]
 * @param {RegistroAnticipo[]} [semilla] Registros con que arranca (los de ejemplo).
 */
export function crearAnticiposStore(storage = null, semilla = REGISTROS_ANTICIPOS) {
  let registros = cargar();
  /** @type {Set<() => void>} */
  const oyentes = new Set();

  function cargar() {
    if (!storage) return semilla;
    try {
      const crudo = storage.getItem(CLAVE_STORAGE);
      const lista = crudo ? JSON.parse(crudo) : null;
      return Array.isArray(lista) ? lista : semilla;
    } catch {
      return semilla;
    }
  }

  return {
    /** Lista vigente: misma referencia hasta la próxima escritura. */
    instantanea: () => registros,
    /** Lo que ve el servidor (SSR) y el primer render: los de ejemplo. */
    semilla: () => semilla,
    /**
     * Reemplaza la lista con `cambiar(lista)`. Si devuelve la misma referencia no avisa
     * (así una sincronización sin cambios no vuelve a renderizar).
     * @param {(rs: RegistroAnticipo[]) => RegistroAnticipo[]} cambiar
     */
    actualizar(cambiar) {
      const nueva = cambiar(registros);
      if (nueva === registros) return;
      registros = nueva;
      try { storage?.setItem(CLAVE_STORAGE, JSON.stringify(registros)); } catch { /* sin espacio o bloqueado: queda en memoria */ }
      for (const fn of oyentes) fn();
    },
    /** @param {() => void} fn */
    suscribir(fn) {
      oyentes.add(fn);
      return () => { oyentes.delete(fn); };
    },
  };
}

/** sessionStorage si existe y es accesible (puede lanzar SecurityError); si no, null. */
function storageSeguro() {
  try { return typeof window !== 'undefined' ? window.sessionStorage : null; } catch { return null; }
}

/** Singleton de la app; en el servidor no hay sessionStorage y queda en memoria. */
export const anticiposStore = crearAnticiposStore(storageSeguro());

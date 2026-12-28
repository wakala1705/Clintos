// Fábrica de almacenes compartidos entre pantallas: una lista inmutable con espejo en
// sessionStorage, así se conserva al navegar y al recargar (se pierde al cerrar la pestaña).
// SIMULA el backend: con API, cada almacén pasa a ser la caché de sus consultas. Sin React:
// cada módulo tiene su hook con useSyncExternalStore. La usan anticiposStore, facturasStore,
// comprobantesStore y tercerosStore. Probada en __tests__/sessionStore.test.mjs.

/**
 * @template T
 * @param {{ clave: string, semilla: T[], storage?: { getItem: (k: string) => string | null, setItem: (k: string, v: string) => void } | null }} opciones
 *   `semilla`: lista con que arranca (los datos de ejemplo).
 */
export function crearSessionStore({ clave, semilla, storage = null }) {
  let lista = cargar();
  /** @type {Set<() => void>} */
  const oyentes = new Set();

  function cargar() {
    if (!storage) return semilla;
    try {
      const crudo = storage.getItem(clave);
      const guardada = crudo ? JSON.parse(crudo) : null;
      return Array.isArray(guardada) ? guardada : semilla;
    } catch {
      return semilla;
    }
  }

  return {
    /** Lista vigente: misma referencia hasta la próxima escritura. */
    instantanea: () => lista,
    /** Lo que ve el servidor (SSR) y el primer render: los de ejemplo. */
    semilla: () => semilla,
    /**
     * Reemplaza la lista con `cambiar(lista)`. Si devuelve la misma referencia no avisa
     * (así una sincronización sin cambios no vuelve a renderizar).
     * @param {(lista: T[]) => T[]} cambiar
     */
    actualizar(cambiar) {
      const nueva = cambiar(lista);
      if (nueva === lista) return;
      lista = nueva;
      try { storage?.setItem(clave, JSON.stringify(lista)); } catch { /* sin espacio o bloqueado: queda en memoria */ }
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
export function storageSeguro() {
  try { return typeof window !== 'undefined' ? window.sessionStorage : null; } catch { return null; }
}

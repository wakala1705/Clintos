// @ts-check
// Store en memoria de programaciones y citas (SIMULA la persistencia de un
// backend). Inmutable: cada escritura reemplaza el estado. `crear` es
// idempotente por `clave`: reintentar nunca duplica registros. El espejo en
// sessionStorage mantiene los datos durante la navegación del prototipo.

const CLAVE_STORAGE = 'mag-programaciones';

/** @returns {{secuencia: number, programaciones: Record<string, any>, citas: Record<string, any>, claves: Record<string, string>}} */
function estadoVacio() {
  return { secuencia: 0, programaciones: {}, citas: {}, claves: {} };
}

/** @param {{getItem:(k:string)=>string|null,setItem:(k:string,v:string)=>void}|null} [storage] */
export function crearStore(storage = null) {
  let estado = cargar();

  /** @type {Set<() => void>} */
  const oyentes = new Set();
  function notificar() {
    for (const fn of oyentes) fn();
  }

  function cargar() {
    if (!storage) return estadoVacio();
    try {
      const crudo = storage.getItem(CLAVE_STORAGE);
      return crudo ? { ...estadoVacio(), ...JSON.parse(crudo) } : estadoVacio();
    } catch {
      return estadoVacio();
    }
  }

  function guardar() {
    try {
      storage?.setItem(CLAVE_STORAGE, JSON.stringify(estado));
    } catch {
      // storage lleno o no disponible: el store sigue funcionando en memoria.
    }
  }

  const citasDe = (/** @type {string} */ id) => (estado.programaciones[id]?.citaIds ?? []).map((/** @type {string} */ cid) => estado.citas[cid]);

  return {
    /** @param {any} entrada */
    crear(entrada) {
      const existente = estado.claves[entrada.clave];
      if (existente) {
        return { programacion: estado.programaciones[existente], citas: citasDe(existente), reutilizada: true };
      }
      const disponibles = entrada.resultados.filter((/** @type {any} */ x) => x.estado === 'disponible');
      if (disponibles.length === 0) throw new Error('No hay citas disponibles para crear.');

      const secuencia = estado.secuencia + 1;
      const id = `PRG-${entrada.anio}-${String(secuencia).padStart(4, '0')}`;
      const citas = disponibles.map((/** @type {any} */ x, /** @type {number} */ i) => ({
        id: `${id}-C${String(i + 1).padStart(2, '0')}`,
        programacionId: id,
        pacienteId: entrada.paciente.id,
        pacienteNombre: entrada.paciente.nombre,
        servicioCodigo: entrada.servicio.codigo,
        servicioNombre: entrada.servicio.nombre,
        profesionalId: x.profesional?.id ?? null,
        profesionalNombre: x.profesional?.nombre ?? null,
        fecha: x.fecha,
        hora: x.hora,
        horaFin: x.horaFin,
        estado: /** @type {const} */ ('Programada'),
      }));
      const conflictos = entrada.resultados
        .filter((/** @type {any} */ x) => x.estado === 'conflicto')
        .map((/** @type {any} */ x) => ({ fecha: x.fecha, hora: x.hora, motivo: x.motivo }));
      const programacion = {
        id,
        clave: entrada.clave,
        paciente: entrada.paciente,
        servicio: entrada.servicio,
        asignacion: entrada.asignacion,
        recurrencia: entrada.recurrencia,
        informacion: entrada.informacion,
        solicitadas: entrada.resultados.length,
        creadas: citas.length,
        omitidas: conflictos.length,
        citaIds: citas.map((/** @type {any} */ c) => c.id),
        conflictos,
        primeraFecha: citas[0].fecha,
        ultimaFecha: citas[citas.length - 1].fecha,
        creadoEn: entrada.creadoEn,
      };
      estado = {
        secuencia,
        programaciones: { ...estado.programaciones, [id]: programacion },
        citas: { ...estado.citas, ...Object.fromEntries(citas.map((/** @type {any} */ c) => [c.id, c])) },
        claves: { ...estado.claves, [entrada.clave]: id },
      };
      guardar();
      notificar();
      return { programacion, citas, reutilizada: false };
    },
    obtener: (/** @type {string} */ id) => estado.programaciones[id] ?? null,
    citasDe,
    listar: () => Object.values(estado.programaciones),
    /** Estado completo, inmutable: misma referencia hasta la próxima escritura. */
    instantanea: () => estado,
    /** @param {string} clave */
    idPorClave: (clave) => estado.claves[clave] ?? null,
    /** @param {() => void} fn @returns {() => void} */
    suscribir(fn) {
      oyentes.add(fn);
      return () => { oyentes.delete(fn); };
    },
    reiniciar() {
      estado = estadoVacio();
      guardar();
      notificar();
    },
  };
}

/** sessionStorage si existe y es accesible (puede lanzar SecurityError); si no, null. */
function storageSeguro() {
  try { return typeof window !== 'undefined' ? window.sessionStorage : null; } catch { return null; }
}

/** Singleton de la app; en el servidor (SSR) no hay sessionStorage y queda en memoria. */
export const store = crearStore(storageSeguro());

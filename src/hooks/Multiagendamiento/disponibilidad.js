// @ts-check
// Validación de disponibilidad SIMULADA y determinista (spec §5): mismo
// escenario, mismo resultado. Ninguna función lee la hora actual ni usa azar.
import { aMinutos } from './fechasISO.js';

/** @typedef {'dia-no-habilitado'|'fecha-restringida'|'cita-duplicada'|'fuera-horario'|'profesional-ocupado'|'profesional-no-disponible'|'recurso-ocupado'} Motivo */
/** @typedef {{ id: string, nombre: string }} ProfesionalRef */
/** @typedef {{ fecha: string, diaIdx: number, hora: string, horaFin: string }} Candidata */
/** @typedef {{ festivos: string[], diasHabilitados: number[], restringidas: any[], citasPaciente: any[], citasOcupadas: any[], ausencias: any[], recursosOcupados: any[] }} Agenda */
/** @typedef {{ fecha: string, diaIdx: number, hora: string, horaFin: string, estado: 'disponible'|'conflicto'|'pendiente', profesional: ProfesionalRef|null, motivo: Motivo|null }} ResultadoFecha */

/** @type {Record<Motivo, string>} */
export const MOTIVOS = {
  'dia-no-habilitado': 'Día no habilitado',
  'fecha-restringida': 'Fecha restringida',
  'cita-duplicada': 'Cita duplicada',
  'fuera-horario': 'Fuera de horario',
  'profesional-ocupado': 'Profesional ocupado',
  'profesional-no-disponible': 'Profesional no disponible',
  'recurso-ocupado': 'Recurso ocupado',
};

function solapa(/** @type {string} */ horaA, /** @type {number} */ durA, /** @type {string} */ horaB, /** @type {number} */ durB) {
  const a = aMinutos(horaA);
  const b = aMinutos(horaB);
  return a < b + durB && b < a + durA;
}

/**
 * Reglas que no dependen del profesional.
 * @param {Candidata} c @param {Agenda} agenda @param {string} servicioCodigo @param {string} pacienteId
 * @returns {Motivo|null}
 */
function motivoGlobal(c, agenda, servicioCodigo, pacienteId) {
  if (agenda.festivos.includes(c.fecha) || !agenda.diasHabilitados.includes(c.diaIdx)) return 'dia-no-habilitado';
  if (agenda.restringidas.some((r) => r.fecha === c.fecha)) return 'fecha-restringida';
  if (agenda.citasPaciente.some((x) => x.pacienteId === pacienteId && x.fecha === c.fecha && x.servicioCodigo === servicioCodigo)) {
    return 'cita-duplicada';
  }
  return null;
}

/**
 * Reglas por profesional, en el orden del spec.
 * @param {Candidata} c @param {any} p @param {Agenda} agenda
 * @returns {Motivo|null}
 */
function motivoProfesional(c, p, agenda) {
  const dur = aMinutos(c.horaFin) - aMinutos(c.hora);
  /** @type {{inicio: string, fin: string}[]} */
  const bloques = p.horarioSemanal[c.diaIdx] ?? [];
  if (aMinutos(c.hora) >= aMinutos(c.horaFin)) return 'fuera-horario';
  const dentro = bloques.some((b) => aMinutos(c.hora) >= aMinutos(b.inicio) && aMinutos(c.horaFin) <= aMinutos(b.fin));
  if (!dentro) return 'fuera-horario';
  if (agenda.citasOcupadas.some((o) => o.profesionalId === p.id && o.fecha === c.fecha && solapa(c.hora, dur, o.hora, o.duracionMin))) {
    return 'profesional-ocupado';
  }
  if (agenda.ausencias.some((a) => a.profesionalId === p.id && c.fecha >= a.desde && c.fecha <= a.hasta)) {
    return 'profesional-no-disponible';
  }
  if (agenda.recursosOcupados.some((r) => r.recursoId === p.recursoId && r.fecha === c.fecha && solapa(c.hora, dur, r.hora, r.duracionMin))) {
    return 'recurso-ocupado';
  }
  return null;
}

/**
 * Profesionales a consultar: en asignación fija solo el elegido; en
 * automática todos los activos de la especialidad (orden estable del catálogo).
 * @param {any} asignacion @param {string|null|undefined} especialidadId @param {any[]} catalogo
 */
export function profesionalesElegibles(asignacion, especialidadId, catalogo) {
  if (asignacion.modo === 'fija') return catalogo.filter((p) => p.id === asignacion.profesional?.id);
  return catalogo.filter((p) => p.especialidadId === especialidadId && p.activo);
}

/**
 * @param {Candidata[]} candidatas
 * @returns {ResultadoFecha[]} todas las fechas como "pendiente de validación"
 */
export function resultadosPendientes(candidatas) {
  return candidatas.map((c) => ({
    fecha: c.fecha, diaIdx: c.diaIdx, hora: c.hora, horaFin: c.horaFin, estado: 'pendiente', profesional: null, motivo: null,
  }));
}

export function resumir(/** @type {{estado: string}[]} */ resultados) {
  const solicitadas = resultados.length;
  const disponibles = resultados.filter((r) => r.estado === 'disponible').length;
  const conflictos = resultados.filter((r) => r.estado === 'conflicto').length;
  /** @type {'completa'|'parcial'|'ninguna'} */
  let estado = 'parcial';
  if (disponibles === 0) estado = 'ninguna';
  else if (conflictos === 0) estado = 'completa';
  return { solicitadas, disponibles, conflictos, estado };
}

/**
 * Valida cada fecha candidata. En asignación fija consulta siempre al
 * profesional elegido; en automática recorre los elegibles y asigna el
 * primero libre (si ninguno, el motivo es el del último descartado).
 * @param {{candidatas: Candidata[], modo: string, profesionales: any[], agenda: Agenda, servicioCodigo: string, pacienteId: string}} params
 */
export function validarDisponibilidad({
  candidatas, modo, profesionales, agenda, servicioCodigo, pacienteId,
}) {
  /** @type {ResultadoFecha[]} */
  const resultados = candidatas.map((c) => {
    const base = { fecha: c.fecha, diaIdx: c.diaIdx, hora: c.hora, horaFin: c.horaFin };
    const refFija = modo === 'fija' && profesionales[0]
      ? { id: profesionales[0].id, nombre: profesionales[0].nombre }
      : null;
    const global = motivoGlobal(c, agenda, servicioCodigo, pacienteId);
    if (global) return { ...base, estado: 'conflicto', profesional: refFija, motivo: global };
    /** @type {Motivo|null} */
    let ultimo = null;
    for (const p of profesionales) {
      const m = motivoProfesional(c, p, agenda);
      if (!m) return { ...base, estado: 'disponible', profesional: { id: p.id, nombre: p.nombre }, motivo: null };
      ultimo = m;
    }
    return { ...base, estado: 'conflicto', profesional: refFija, motivo: ultimo ?? 'profesional-no-disponible' };
  });
  return { resultados, resumen: resumir(resultados) };
}

/** Hash determinista (djb2) para la "deriva" simulada. */
export function hashTexto(/** @type {string} */ s) {
  let h = 5381;
  for (let i = 0; i < s.length; i += 1) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h;
}

/**
 * SIMULACIÓN de un cambio de disponibilidad entre la validación y la
 * confirmación (otro usuario tomó un cupo): una fecha disponible, elegida de
 * forma determinista por la semilla, pasa a "profesional ocupado".
 * @param {ResultadoFecha[]} resultados @param {string} semilla
 */
export function aplicarCambioSimulado(resultados, semilla) {
  const indices = resultados.map((r, i) => (r.estado === 'disponible' ? i : -1)).filter((i) => i >= 0);
  if (indices.length === 0) return resultados;
  const objetivo = indices[hashTexto(semilla) % indices.length];
  return resultados.map((r, i) => (i === objetivo ? { ...r, estado: 'conflicto', motivo: 'profesional-ocupado' } : r));
}

/** true si ambas listas representan exactamente lo mismo. */
export function compararResultados(/** @type {ResultadoFecha[]} */ a, /** @type {ResultadoFecha[]} */ b) {
  return a.length === b.length && a.every((r, i) => (
    r.fecha === b[i].fecha && r.hora === b[i].hora && r.estado === b[i].estado
    && r.motivo === b[i].motivo && r.profesional?.id === b[i].profesional?.id
  ));
}

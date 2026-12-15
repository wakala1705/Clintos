// @ts-check
// Adaptador entre Multiagendamiento y la grilla de Programar cita (spec
// 2026-12-15-multiagendamiento-agenda-choques §3.1). Cada módulo conserva su
// catálogo de profesionales; este es el ÚNICO lugar donde se cruzan sus ids.
// Lógica pura: no usa Date ni React. Con backend real desaparece (la API
// devolverá citas con fecha e ids únicos).
import { DOCTORS } from './agendaMockData.js';
import { aMinutos, diaSemanaIdx } from '../Multiagendamiento/fechasISO.js';

/** @typedef {{ programaciones: Record<string, any>, citas: Record<string, any> }} Instantanea */

/** id de profesional de Multiagendamiento → id de DOCTORS. */
export const PROFESIONAL_A_GRILLA = Object.freeze(/** @type {Record<string, string>} */ ({
  'med-ana': 'd1',
  'med-julian': 'd2',
  'med-andres': 'd6',
  'med-laura': 'd11',
  'med-sergio': 'd12',
  'med-mateo': 'd13',
  'ft-daniela': 'd14',
  'ft-felipe': 'd15',
}));

/** Finalidad de la programación → clave de TIPO_LABEL (solo primera/control/urgencia). */
/** @type {Record<string, string>} */
const FINALIDAD_A_TIPO = { 'Primera vez': 'primera', Urgencia: 'urgencia' };

/** 'YYYY-MM-DD' → 'D/M/AAAA' (formato de fechaSolicitud en APPOINTMENTS). */
function fechaSolicitud(/** @type {string} */ iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d}/${m}/${y}`;
}

/**
 * Citas del store que caen en la semana visible, con la forma de APPOINTMENTS.
 * @param {Instantanea} inst
 * @param {string[]} dias Lunes a viernes visibles, 'YYYY-MM-DD' (índice = `day`)
 */
export function citasParaGrilla(inst, dias) {
  /** @type {any[]} */
  const salida = [];
  for (const c of Object.values(inst.citas)) {
    const day = dias.indexOf(c.fecha);
    const doctorId = PROFESIONAL_A_GRILLA[c.profesionalId];
    if (day < 0 || !doctorId) continue;
    const prog = inst.programaciones[c.programacionId];
    /** @type {string[]} */
    const ids = prog?.citaIds ?? [];
    salida.push({
      id: c.id,
      doctorId,
      day,
      start: c.hora,
      duration: 1,
      duracionMin: aMinutos(c.horaFin) - aMinutos(c.hora),
      patient: c.pacienteNombre,
      doc: prog?.paciente?.documento ?? '—',
      eps: '—',
      tipo: FINALIDAD_A_TIPO[prog?.informacion?.finalidad] ?? 'control',
      estado: 'agendada',
      motivo: c.servicioNombre,
      servicio: c.servicioNombre,
      telefonoAviso: prog?.informacion?.telefono || '—',
      fechaSolicitud: prog?.creadoEn ? fechaSolicitud(prog.creadoEn) : '—',
      consecutivo: c.id,
      programacionId: c.programacionId,
      ordenEnProgramacion: { n: ids.indexOf(c.id) + 1, total: ids.length },
    });
  }
  return salida;
}

/**
 * Destino de "Ver en agenda": la primera cita de la programación que se puede
 * pintar en la grilla (lunes a viernes: sábados y domingos no se muestran).
 * @param {Instantanea} inst @param {string} programacionId
 * @returns {{ fecha: string, doctorId: string, especialidadId: string } | null}
 */
export function primeraCitaParaAgenda(inst, programacionId) {
  /** @type {string[]} */
  const ids = inst.programaciones[programacionId]?.citaIds ?? [];
  for (const cid of ids) {
    const c = inst.citas[cid];
    const doctorId = c && PROFESIONAL_A_GRILLA[c.profesionalId];
    const doctor = doctorId ? DOCTORS.find((d) => d.id === doctorId) : null;
    if (c && diaSemanaIdx(c.fecha) <= 4 && doctorId && doctor) return { fecha: c.fecha, doctorId, especialidadId: doctor.especialidadId };
  }
  return null;
}

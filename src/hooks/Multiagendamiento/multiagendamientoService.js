// @ts-check
// Única puerta de la UI hacia los datos y las reglas del Multiagendamiento.
// TODO el prototipo es SIMULADO: para conectar un backend real basta
// reimplementar este archivo con la misma firma; la UI no cambia.
import {
  aplicarCambioSimulado, compararResultados, hashTexto, profesionalesElegibles, resumir, validarDisponibilidad,
} from './disponibilidad.js';
import { aMinutos } from './fechasISO.js';
import { generarFechas } from './recurrencia.js';
import { disponibilidadReferencial } from './formato.js';
import {
  AGENDA, CONFIG_INSTITUCIONAL_INICIAL, CONTRATOS, ESPECIALIDADES, FINALIDADES, HOY_DEMO,
  PACIENTES, PROFESIONALES, REGIMENES, SERVICIOS, USUARIO_ACTUAL,
} from './mockMultiagendamiento.js';
import { store } from './programacionesStore.js';
import { firmaDisponibilidad } from './validaciones.js';

let latenciaMs = 250;
/** Claves cuyo error de creación ya se simuló una vez. */
const fallosAplicados = new Set();

export function configurarServicio(/** @type {{latenciaMs?: number}} */ opciones) {
  if (typeof opciones.latenciaMs === 'number') latenciaMs = opciones.latenciaMs;
}

/** Vacía las programaciones creadas y la memoria de la simulación (panel de demo y tests). */
export function borrarProgramaciones() {
  store.reiniciar();
  fallosAplicados.clear();
}

/** Alias histórico usado por los tests. */
export const reiniciarServicio = borrarProgramaciones;

const esperar = () => new Promise((resolver) => { setTimeout(resolver, latenciaMs); });

/** "Hoy" fijo del prototipo, para que los escenarios sean reproducibles. */
export function hoyISO() {
  return HOY_DEMO;
}

export function claveBorrador(borrador) {
  return `borr-${hashTexto(firmaDisponibilidad(borrador) + JSON.stringify(borrador.informacion)).toString(36)}`;
}

export async function obtenerConfigInstitucional() {
  await esperar();
  return CONFIG_INSTITUCIONAL_INICIAL;
}

export async function obtenerUsuarioActual() {
  await esperar();
  return USUARIO_ACTUAL;
}

const normalizar = (/** @type {string} */ s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[.\s-]/g, '');

export async function buscarPacientes(/** @type {string} */ texto) {
  await esperar();
  const q = normalizar(texto);
  if (!q) return PACIENTES;
  return PACIENTES.filter((p) => normalizar(p.documento).includes(q) || normalizar(p.nombre).includes(q));
}

export async function listarRegimenes() {
  await esperar();
  return REGIMENES;
}

export async function listarEspecialidades(/** @type {string} */ _regimenId) {
  await esperar();
  return ESPECIALIDADES.map((e) => ({
    ...e,
    profesionales: PROFESIONALES.filter((p) => p.especialidadId === e.id && p.activo).length,
  }));
}

export async function listarProfesionales(/** @type {string} */ especialidadId) {
  await esperar();
  return PROFESIONALES
    .filter((p) => p.especialidadId === especialidadId && p.activo)
    .map((p) => ({ ...p, disponibilidad: disponibilidadReferencial(p) }));
}

export async function listarContratos(/** @type {{regimenId: string}} */ { regimenId }) {
  await esperar();
  return CONTRATOS.filter((c) => c.regimenId === regimenId && c.vigente);
}

/** Servicios del contrato que ofrece la especialidad elegida. */
export async function listarServicios(/** @type {string} */ contratoId, /** @type {string} */ especialidadId) {
  await esperar();
  return SERVICIOS.filter((s) => s.contratoIds.includes(contratoId) && s.especialidadIds.includes(especialidadId));
}

export async function listarFinalidades() {
  await esperar();
  return FINALIDADES;
}

/**
 * Agenda simulada + citas ya creadas por otras programaciones (spec
 * 2026-12-15 §3.5). `excluirId`: programación cuyas citas no cuentan (la de
 * esta misma confirmación, para que un reintento no choque contra sí mismo).
 * @param {string|null} excluirId
 */
function agendaEfectiva(excluirId) {
  const existentes = Object.values(store.instantanea().citas)
    .filter((/** @type {any} */ c) => c.programacionId !== excluirId);
  return {
    ...AGENDA,
    citasOcupadas: [
      ...AGENDA.citasOcupadas,
      ...existentes
        .filter((/** @type {any} */ c) => c.profesionalId)
        .map((/** @type {any} */ c) => ({
          profesionalId: c.profesionalId, fecha: c.fecha, hora: c.hora, duracionMin: aMinutos(c.horaFin) - aMinutos(c.hora),
        })),
    ],
    citasPaciente: [
      ...AGENDA.citasPaciente,
      ...existentes.map((/** @type {any} */ c) => ({
        pacienteId: c.pacienteId, fecha: c.fecha, hora: c.hora, servicioCodigo: c.servicioCodigo,
      })),
    ],
  };
}

/** @param {any} borrador @param {string} [clave] */
function calcular(borrador, clave) {
  const candidatas = generarFechas(borrador.recurrencia);
  return validarDisponibilidad({
    candidatas,
    modo: borrador.asignacion.modo,
    profesionales: profesionalesElegibles(borrador.asignacion, borrador.especialidad?.id, PROFESIONALES),
    agenda: agendaEfectiva(clave ? store.idPorClave(clave) : null),
    servicioCodigo: borrador.servicio?.codigo,
    pacienteId: borrador.paciente?.id,
  });
}

export async function validarDisponibilidadServicio(borrador) {
  await esperar();
  return calcular(borrador);
}

/**
 * Revalida y crea las citas. Ver el plan (Task 7) para las 4 reglas.
 * @returns {Promise<any>}
 */
export async function confirmarProgramacion(borrador, /** @type {{clave: string}} */ { clave }) {
  await esperar();
  let { resultados } = calcular(borrador, clave);
  // El cambio simulado se aplica de forma determinista en cada llamada
  // (depende solo de la clave), así la revalidación es estable al reintentar.
  if (borrador.demo?.cambioDisponibilidad) {
    resultados = aplicarCambioSimulado(resultados, clave);
  }
  const resumen = resumir(resultados);
  const previos = borrador.disponibilidad?.resultados ?? [];
  if (resumen.disponibles === 0 || !compararResultados(previos, resultados)) {
    return { tipo: 'cambio', resultados, resumen };
  }
  if (borrador.demo?.errorCreacion && !fallosAplicados.has(clave)) {
    fallosAplicados.add(clave);
    return {
      tipo: 'error',
      mensaje: 'El servicio de agenda no respondió. No se creó ninguna cita.',
      reintentable: true,
    };
  }
  const { programacion, citas, reutilizada } = store.crear({
    clave,
    paciente: { id: borrador.paciente.id, nombre: borrador.paciente.nombre, documento: `${borrador.paciente.tipoDoc} ${borrador.paciente.documento}` },
    servicio: { codigo: borrador.servicio.codigo, nombre: borrador.servicio.nombre },
    asignacion: borrador.asignacion,
    recurrencia: borrador.recurrencia,
    informacion: borrador.informacion,
    resultados,
    creadoEn: hoyISO(),
    anio: hoyISO().slice(0, 4),
  });
  return {
    tipo: 'creada', programacion, citas, reutilizada, resultado: programacion.omitidas === 0 ? 'completo' : 'parcial',
  };
}

export async function obtenerProgramacion(/** @type {string} */ id) {
  await esperar();
  return store.obtener(id);
}

export async function listarCitasDeProgramacion(/** @type {string} */ id) {
  await esperar();
  return store.citasDe(id);
}

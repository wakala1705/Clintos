// @ts-check
import { recurrenciaVacia } from './recurrencia.js';
import {
  CONTRATOS, ESCENARIOS, ESPECIALIDADES, HOY_DEMO, PACIENTES, PROFESIONALES, REGIMENES, SERVICIOS,
} from './mockMultiagendamiento.js';

export const SIN_ASIGNACION = { modo: null, profesional: null };

/** @param {string} hoy */
export function borradorInicial(hoy) {
  return {
    paciente: null,
    regimen: null,
    especialidad: null,
    asignacion: SIN_ASIGNACION,
    contrato: null,
    servicio: null,
    recurrencia: recurrenciaVacia(hoy),
    disponibilidad: null,
    informacion: { finalidad: '', telefono: '' },
    demo: { errorCreacion: false, cambioDisponibilidad: false },
  };
}

/**
 * Reducer puro del borrador. Cada selección que cambia restablece las
 * dependientes (cadena régimen → especialidad → profesional/contrato →
 * servicio) y cualquier cambio que afecte las fechas descarta la validación
 * de disponibilidad. Elegir el mismo valor es un no-op.
 * @param {ReturnType<typeof borradorInicial>} b @param {{ type: string, valor?: any }} a
 */
export function borradorReducer(b, a) {
  switch (a.type) {
    case 'paciente':
      return {
        ...b,
        paciente: a.valor,
        informacion: {
          ...b.informacion,
          telefono: b.informacion.telefono || String(a.valor?.celular ?? '').replace(/\D/g, ''),
        },
      };
    case 'regimen':
      if (b.regimen?.id === a.valor?.id) return b;
      return {
        ...b, regimen: a.valor, especialidad: null, asignacion: SIN_ASIGNACION, contrato: null, servicio: null, disponibilidad: null,
      };
    case 'especialidad':
      if (b.especialidad?.id === a.valor?.id) return b;
      return {
        ...b, especialidad: a.valor, asignacion: SIN_ASIGNACION, contrato: null, servicio: null, disponibilidad: null,
      };
    case 'asignacion':
      return { ...b, asignacion: a.valor, disponibilidad: null };
    case 'contrato':
      if (b.contrato?.id === a.valor?.id) return b;
      return { ...b, contrato: a.valor, servicio: null, disponibilidad: null };
    case 'servicio':
      if (b.servicio?.codigo === a.valor?.codigo) return b;
      return {
        ...b,
        servicio: a.valor,
        recurrencia: { ...b.recurrencia, duracionMin: a.valor?.duracionMin ?? 30 },
        disponibilidad: null,
      };
    case 'recurrencia':
      return { ...b, recurrencia: { ...b.recurrencia, ...a.valor }, disponibilidad: null };
    case 'disponibilidad':
      return { ...b, disponibilidad: a.valor };
    case 'informacion':
      return { ...b, informacion: { ...b.informacion, ...a.valor } };
    case 'demo':
      return { ...b, demo: { ...b.demo, ...a.valor } };
    case 'reemplazar':
      return a.valor;
    default:
      return b;
  }
}

/**
 * Borrador completo hasta el paso de recurrencia para un escenario de demo
 * (paciente Carlos Muñoz, Contributivo, Medicina Interna, contrato CT-0142,
 * servicio 890302C). null si el id no existe.
 */
export function borradorDeEscenario(/** @type {string} */ id) {
  const e = ESCENARIOS.find((x) => x.id === id);
  if (!e) return null;
  const servicio = SERVICIOS.find((s) => s.codigo === '890302C');
  const profesional = e.profesionalId ? PROFESIONALES.find((p) => p.id === e.profesionalId) : null;
  const regimen = REGIMENES.find((r) => r.id === 'CONTRIBUTIVO');
  const especialidad = ESPECIALIDADES.find((x) => x.id === 'MI');
  const contrato = CONTRATOS.find((c) => c.id === 'CT-0142');
  const base = borradorReducer(borradorInicial(HOY_DEMO), { type: 'paciente', valor: PACIENTES[0] });
  return {
    ...base,
    regimen: regimen ? { id: regimen.id, nombre: regimen.nombre } : null,
    especialidad,
    asignacion: e.asignacion === 'fija' && profesional
      ? { modo: /** @type {'fija'} */ ('fija'), profesional: { id: profesional.id, nombre: profesional.nombre } }
      : { modo: /** @type {'automatica'} */ ('automatica'), profesional: null },
    contrato: contrato ? { id: contrato.id, numero: contrato.numero, nombre: contrato.nombre } : null,
    servicio,
    recurrencia: { ...e.recurrencia, duracionMin: servicio?.duracionMin ?? 30 },
  };
}

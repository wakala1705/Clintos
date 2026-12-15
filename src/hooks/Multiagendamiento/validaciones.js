// @ts-check
import { aMinutos, esISOValida, diffDias } from './fechasISO.js';
import {
  frecuenciaDe, generarFechas, intervaloDe, MAX_INTERVALO, soloHorarioComun, TOPE_CITAS, TOPE_DIAS,
} from './recurrencia.js';

const UNIDAD_INTERVALO = { semanal: 'semanas', diaria: 'días', mensual: 'meses' };

const HORA_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Valida la configuración de recurrencia (spec §3 paso 6 y §7).
 * `errores.horas` mapea índice de día → mensaje (horario por día).
 * @param {import('./recurrencia.js').Recurrencia} cfg @param {string} hoy
 */
export function validarRecurrencia(cfg, hoy) {
  /** @type {{ inicio?: string, intervalo?: string, dias?: string, mensual?: string, hora?: string, horas?: Record<number,string>, hasta?: string, cantidad?: string }} */
  const errores = {};

  if (!esISOValida(cfg.inicio)) errores.inicio = 'Selecciona la fecha inicial.';
  else if (cfg.inicio < hoy) errores.inicio = 'La fecha inicial no puede ser anterior a hoy.';

  const frecuencia = frecuenciaDe(cfg);
  const intervalo = intervaloDe(cfg);
  const max = MAX_INTERVALO[frecuencia];
  if (!Number.isInteger(intervalo) || intervalo < 1 || intervalo > max) {
    errores.intervalo = `Indica un intervalo entre 1 y ${max} ${UNIDAD_INTERVALO[frecuencia]}.`;
  }
  if (frecuencia === 'mensual') {
    const m = cfg.mensual;
    if (!m) errores.mensual = 'Indica el día del mes.';
    else if (m.modo === 'dia-mes') {
      if (!(Number.isInteger(m.dia) && m.dia >= 1 && m.dia <= 31)) errores.mensual = 'Indica un día del mes entre 1 y 31.';
    } else if (!([1, 2, 3, 4, -1].includes(m.ordinal) && Number.isInteger(m.diaSemana) && m.diaSemana >= 0 && m.diaSemana <= 6)) {
      errores.mensual = 'Indica la semana y el día.';
    }
  } else if (frecuencia === 'semanal' && cfg.dias.length === 0) errores.dias = 'Selecciona al menos un día de atención.';

  // Diaria y mensual solo admiten horario común: no tienen días de la semana fijos.
  if (cfg.horario.modo === 'comun' || soloHorarioComun(cfg)) {
    const hora = cfg.horario.modo === 'comun' ? cfg.horario.hora : '';
    if (!HORA_RE.test(hora)) errores.hora = 'Indica la hora de inicio.';
    else if (aMinutos(hora) + cfg.duracionMin > 1440) errores.hora = 'La cita debe terminar el mismo día (antes de las 24:00).';
  } else {
    /** @type {Record<number,string>} */
    const faltan = {};
    for (const d of cfg.dias) {
      const h = cfg.horario.horas?.[d] ?? '';
      if (!HORA_RE.test(h)) faltan[d] = 'Falta la hora.';
      else if (aMinutos(h) + cfg.duracionMin > 1440) faltan[d] = 'Debe terminar antes de las 24:00.';
    }
    if (Object.keys(faltan).length > 0) errores.horas = faltan;
  }

  if (cfg.fin.tipo === 'fecha') {
    if (!esISOValida(cfg.fin.hasta)) errores.hasta = 'Selecciona la fecha final.';
    else if (esISOValida(cfg.inicio) && cfg.fin.hasta < cfg.inicio) {
      errores.hasta = 'La fecha final debe ser igual o posterior a la inicial.';
    } else if (esISOValida(cfg.inicio) && diffDias(cfg.inicio, cfg.fin.hasta) > TOPE_DIAS) {
      errores.hasta = 'El periodo no puede superar 2 años.';
    }
  } else if (!Number.isInteger(cfg.fin.n) || cfg.fin.n < 1 || cfg.fin.n > TOPE_CITAS) {
    errores.cantidad = `Indica una cantidad entera entre 1 y ${TOPE_CITAS}.`;
  }

  if (Object.keys(errores).length === 0) {
    const generadas = generarFechas(cfg).length;
    if (cfg.fin.tipo === 'fecha') {
      if (generadas === 0) errores.hasta = frecuencia === 'mensual'
        ? 'El periodo no contiene ninguna fecha para el día del mes elegido.'
        : 'El periodo no contiene ninguna fecha para los días elegidos.';
      else if (generadas > TOPE_CITAS) errores.hasta = `El periodo genera más de ${TOPE_CITAS} citas; acórtalo.`;
    } else if (generadas < cfg.fin.n) {
      errores.cantidad = `Dentro del máximo de 2 años solo se alcanzan ${generadas} citas.`;
    }
  }
  return { ok: Object.keys(errores).length === 0, errores };
}

export function validarPaciente(/** @type {{estado?: string}|null|undefined} */ p) {
  if (!p) return { ok: false, codigo: /** @type {const} */ ('no-encontrado') };
  if (p.estado !== 'activo') return { ok: false, codigo: /** @type {const} */ ('inactivo') };
  return { ok: true };
}

export function validarPermisos(/** @type {{permisos?: {multiagendamiento?: boolean}}|null|undefined} */ usuario) {
  return usuario?.permisos?.multiagendamiento === true;
}

export function validarServicio(/** @type {{multiagendamiento?: boolean}|null|undefined} */ servicio) {
  return servicio?.multiagendamiento === true;
}

/** Parámetros que afectan la disponibilidad: si cambia alguno, la validación previa deja de valer. */
/** @param {any} borrador */
export function firmaDisponibilidad(borrador) {
  return JSON.stringify([
    borrador.paciente?.id ?? null,
    borrador.especialidad?.id ?? null,
    borrador.asignacion.modo,
    borrador.asignacion.profesional?.id ?? null,
    borrador.servicio?.codigo ?? null,
    borrador.recurrencia,
  ]);
}

/** @param {any} borrador */
export function disponibilidadVigente(borrador) {
  return !!borrador.disponibilidad && borrador.disponibilidad.firma === firmaDisponibilidad(borrador);
}

/** ¿Está completo el paso para avanzar? (también define qué pasos del riel son alcanzables) */
export function puedeContinuar(/** @type {string} */ pasoId, /** @type {any} */ borrador, /** @type {{hoy: string}} */ ctx) {
  switch (pasoId) {
    case 'regimen': return !!borrador.regimen;
    case 'especialidad': return !!borrador.especialidad;
    case 'medico': return borrador.asignacion.modo === 'automatica'
      || (borrador.asignacion.modo === 'fija' && !!borrador.asignacion.profesional);
    case 'contratacion': return !!borrador.contrato;
    case 'servicios': return validarServicio(borrador.servicio);
    case 'recurrencia': return validarRecurrencia(borrador.recurrencia, ctx.hoy).ok;
    case 'disponibilidad': return disponibilidadVigente(borrador) && borrador.disponibilidad.resumen.disponibles > 0;
    case 'informacion': {
      const tel = (borrador.informacion.telefono ?? '').replace(/\s/g, '');
      return !!borrador.informacion.finalidad && /^\d{7,10}$/.test(tel);
    }
    case 'resumen': return true;
    default: return false;
  }
}

/** Campos que pasaron de tener valor a estar vacíos entre dos borradores. */
/** @param {any} antes @param {any} despues */
export function camposInvalidados(antes, despues) {
  /** @type {string[]} */
  const campos = [];
  if (antes.especialidad && !despues.especialidad) campos.push('especialidad');
  if (antes.asignacion.modo && !despues.asignacion.modo) campos.push('asignacion');
  if (antes.contrato && !despues.contrato) campos.push('contrato');
  if (antes.servicio && !despues.servicio) campos.push('servicio');
  if (antes.disponibilidad && !despues.disponibilidad) campos.push('disponibilidad');
  return campos;
}

const NOMBRE_CAMPO = {
  especialidad: 'la especialidad',
  asignacion: 'el profesional',
  contrato: 'el contrato',
  servicio: 'el servicio',
  disponibilidad: 'la validación de disponibilidad',
};

/** Aviso para el usuario cuando un cambio restablece selecciones dependientes (o null). */
/** @param {any} antes @param {any} despues */
export function textoInvalidacion(antes, despues) {
  const campos = camposInvalidados(antes, despues);
  if (campos.length === 0) return null;
  const nombres = campos.map((c) => NOMBRE_CAMPO[/** @type {keyof typeof NOMBRE_CAMPO} */ (c)]);
  const lista = nombres.length === 1
    ? nombres[0]
    : `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}`;
  return `Se restablecieron: ${lista}.`;
}

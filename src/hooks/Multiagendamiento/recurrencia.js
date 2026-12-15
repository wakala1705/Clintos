// @ts-check
import {
  diaSemanaIdx, diasDelMes, diffDias, isoDe, lunesDe, sumarDias, sumarMinutos,
} from './fechasISO.js';

/** Máximo de citas por programación (validación) + 1 de margen para detectar el exceso. */
export const TOPE_CITAS = 200;
/** Máximo de días que abarca una programación (2 años). */
export const TOPE_DIAS = 730;

/** @typedef {{ modo: 'comun', hora: string } | { modo: 'por-dia', horas: Record<number, string> }} HorarioCfg */
/** @typedef {{ tipo: 'fecha', hasta: string } | { tipo: 'cantidad', n: number }} FinCfg */
/** @typedef {'semanal' | 'diaria' | 'mensual'} Frecuencia */
/**
 * Día del mes en que cae la cita mensual: un día fijo (1–31; si el mes es más
 * corto, el último día del mes) o el N-ésimo día de la semana del mes
 * (ordinal 1–4, o -1 = el último).
 * @typedef {{ modo: 'dia-mes', dia: number } | { modo: 'dia-semana', ordinal: number, diaSemana: number }} MensualCfg
 */
/**
 * `frecuencia` ausente = 'semanal' (programaciones guardadas antes de que
 * existieran Diaria y Mensual). Cada frecuencia tiene su propio intervalo, así
 * cambiar de una a otra no pierde lo escrito. `dias` solo aplica a semanal;
 * diaria usa `excluirFinDeSemana` (ausente = true) y mensual usa `mensual`.
 * Diaria y mensual solo admiten horario común (no tienen días de la semana fijos).
 * @typedef {{ frecuencia?: Frecuencia, inicio: string, intervaloSemanas: number, intervaloDias?: number, intervaloMeses?: number, dias: number[], excluirFinDeSemana?: boolean, mensual?: MensualCfg, horario: HorarioCfg, fin: FinCfg, duracionMin: number }} Recurrencia
 */
/** @typedef {{ fecha: string, diaIdx: number, hora: string, horaFin: string }} FechaCandidata */

/** Campo del borrador que guarda el intervalo de cada frecuencia. */
export const CAMPO_INTERVALO = /** @type {const} */ ({
  semanal: 'intervaloSemanas', diaria: 'intervaloDias', mensual: 'intervaloMeses',
});

/** Intervalo máximo por frecuencia (validación y campo numérico). */
export const MAX_INTERVALO = /** @type {const} */ ({ semanal: 8, diaria: 30, mensual: 12 });

/** @param {string} hoy @param {number} [duracionMin] @returns {Recurrencia} */
export function recurrenciaVacia(hoy, duracionMin = 30) {
  return {
    frecuencia: 'semanal',
    inicio: hoy,
    intervaloSemanas: 1,
    intervaloDias: 1,
    intervaloMeses: 1,
    dias: [],
    excluirFinDeSemana: true,
    mensual: { modo: 'dia-mes', dia: Number(hoy.slice(8, 10)) || 1 },
    horario: { modo: 'comun', hora: '' },
    fin: { tipo: 'fecha', hasta: '' },
    duracionMin,
  };
}

/** @param {Recurrencia} cfg @returns {Frecuencia} */
export function frecuenciaDe(cfg) {
  return cfg.frecuencia ?? 'semanal';
}

/** ¿La frecuencia activa solo admite horario común? */
export function soloHorarioComun(/** @type {Recurrencia} */ cfg) {
  return frecuenciaDe(cfg) !== 'semanal';
}

/** Intervalo de la frecuencia activa (en semanas, días o meses). */
export function intervaloDe(/** @type {Recurrencia} */ cfg) {
  const f = frecuenciaDe(cfg);
  if (f === 'diaria') return cfg.intervaloDias ?? 1;
  if (f === 'mensual') return cfg.intervaloMeses ?? 1;
  return cfg.intervaloSemanas;
}

/**
 * Fecha de la cita mensual dentro de un mes (`mes` 1–12), o null si la
 * configuración mensual no es válida.
 * @param {number} anio @param {number} mes @param {MensualCfg} m
 */
export function fechaDelMes(anio, mes, m) {
  const total = diasDelMes(anio, mes);
  if (m.modo === 'dia-mes') {
    if (!Number.isInteger(m.dia) || m.dia < 1 || m.dia > 31) return null;
    return isoDe(anio, mes, Math.min(m.dia, total));
  }
  if (!Number.isInteger(m.diaSemana) || m.diaSemana < 0 || m.diaSemana > 6) return null;
  if (m.ordinal === -1) {
    const ultimo = isoDe(anio, mes, total);
    return sumarDias(ultimo, -((diaSemanaIdx(ultimo) - m.diaSemana + 7) % 7));
  }
  if (!Number.isInteger(m.ordinal) || m.ordinal < 1 || m.ordinal > 4) return null;
  const primero = isoDe(anio, mes, 1);
  return sumarDias(primero, ((m.diaSemana - diaSemanaIdx(primero) + 7) % 7) + (m.ordinal - 1) * 7);
}

/** Hora configurada para un día de la semana ('' si no tiene). */
export function horaDelDia(/** @type {HorarioCfg} */ horario, /** @type {number} */ diaIdx) {
  if (horario.modo === 'comun') return horario.hora || '';
  return horario.horas?.[diaIdx] || '';
}

/**
 * Genera, ordenadas cronológicamente, las fechas candidatas de una recurrencia:
 *  - semanal: las semanas se cuentan (lunes a domingo) desde la semana de la
 *    fecha inicial; con intervalo 2 solo valen las semanas 0, 2, 4…
 *  - diaria: cada N días desde la fecha inicial. Con `excluirFinDeSemana` se
 *    cuentan solo días hábiles (cada 2 = lun, mié, vie, mar, jue…): ninguna
 *    cita se pierde por caer en sábado o domingo.
 *  - mensual: cada N meses contados desde el mes de la fecha inicial, en el
 *    día que indica `mensual` (ver `fechaDelMes`).
 * Por cantidad se continúa hasta tener exactamente N; nunca se cuentan fechas
 * anteriores al inicio. Se corta en `TOPE_CITAS + 1` y a `TOPE_DIAS` días
 * (la validación usa ese exceso para avisar). Una configuración incompleta
 * devuelve [].
 * @param {Recurrencia} cfg
 * @returns {FechaCandidata[]}
 */
export function generarFechas(cfg) {
  const {
    inicio, dias, horario, fin, duracionMin,
  } = cfg;
  const frecuencia = frecuenciaDe(cfg);
  const intervalo = intervaloDe(cfg);
  if (!inicio || !(intervalo >= 1)) return [];
  if (soloHorarioComun(cfg) && horario.modo !== 'comun') return [];
  if (frecuencia === 'mensual' && !cfg.mensual) return [];
  if (frecuencia === 'semanal' && dias.length === 0) return [];

  const limiteDias = sumarDias(inicio, TOPE_DIAS);
  let limite = limiteDias;
  let maximo = TOPE_CITAS + 1;
  if (fin.tipo === 'fecha') {
    if (!fin.hasta) return [];
    limite = fin.hasta < limiteDias ? fin.hasta : limiteDias;
  } else {
    if (!(fin.n >= 1)) return [];
    maximo = Math.min(Math.floor(fin.n), maximo);
  }

  /** @type {FechaCandidata[]} */
  const salida = [];
  /** @param {string} f */
  const agregar = (f) => {
    const diaIdx = diaSemanaIdx(f);
    const hora = horaDelDia(horario, diaIdx);
    if (!hora) return;
    salida.push({
      fecha: f, diaIdx, hora, horaFin: sumarMinutos(hora, duracionMin),
    });
  };

  if (frecuencia === 'mensual') {
    const mensual = /** @type {MensualCfg} */ (cfg.mensual);
    const anio0 = Number(inicio.slice(0, 4));
    const mes0 = Number(inicio.slice(5, 7)) - 1;
    for (let k = 0; salida.length < maximo; k += intervalo) {
      const anio = anio0 + Math.floor((mes0 + k) / 12);
      const mes = ((mes0 + k) % 12) + 1;
      if (isoDe(anio, mes, 1) > limite) break;
      const f = fechaDelMes(anio, mes, mensual);
      if (!f) return [];
      if (f >= inicio && f <= limite) agregar(f);
    }
    return salida;
  }

  if (frecuencia === 'diaria') {
    const excluir = cfg.excluirFinDeSemana !== false;
    let contados = 0;
    for (let f = inicio; f <= limite && salida.length < maximo; f = sumarDias(f, 1)) {
      if (excluir && diaSemanaIdx(f) >= 5) continue;
      if (contados % intervalo === 0) agregar(f);
      contados += 1;
    }
    return salida;
  }

  const lunesInicial = lunesDe(inicio);
  for (let f = inicio; f <= limite && salida.length < maximo; f = sumarDias(f, 1)) {
    if (!dias.includes(diaSemanaIdx(f))) continue;
    if (Math.floor(diffDias(lunesInicial, lunesDe(f)) / 7) % intervalo === 0) agregar(f);
  }
  return salida;
}

/** Cantidad de fechas candidatas (0 si la configuración es incompleta). */
export function contarFechas(/** @type {Recurrencia} */ cfg) {
  return generarFechas(cfg).length;
}

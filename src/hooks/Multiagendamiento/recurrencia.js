// @ts-check
import {
  diaSemanaIdx, diffDias, lunesDe, sumarDias, sumarMinutos,
} from './fechasISO.js';

/** Máximo de citas por programación (validación) + 1 de margen para detectar el exceso. */
export const TOPE_CITAS = 200;
/** Máximo de días que abarca una programación (2 años). */
export const TOPE_DIAS = 730;

/** @typedef {{ modo: 'comun', hora: string } | { modo: 'por-dia', horas: Record<number, string> }} HorarioCfg */
/** @typedef {{ tipo: 'fecha', hasta: string } | { tipo: 'cantidad', n: number }} FinCfg */
/** @typedef {{ inicio: string, intervaloSemanas: number, dias: number[], horario: HorarioCfg, fin: FinCfg, duracionMin: number }} Recurrencia */
/** @typedef {{ fecha: string, diaIdx: number, hora: string, horaFin: string }} FechaCandidata */

/** @param {string} hoy @param {number} [duracionMin] @returns {Recurrencia} */
export function recurrenciaVacia(hoy, duracionMin = 30) {
  return {
    inicio: hoy,
    intervaloSemanas: 1,
    dias: [],
    horario: { modo: 'comun', hora: '' },
    fin: { tipo: 'fecha', hasta: '' },
    duracionMin,
  };
}

/** Hora configurada para un día de la semana ('' si no tiene). */
export function horaDelDia(/** @type {HorarioCfg} */ horario, /** @type {number} */ diaIdx) {
  if (horario.modo === 'comun') return horario.hora || '';
  return horario.horas?.[diaIdx] || '';
}

/**
 * Genera, ordenadas cronológicamente, las fechas candidatas de una
 * recurrencia semanal. Las semanas se cuentan (lunes a domingo) desde la
 * semana de la fecha inicial: con intervalo 2 solo valen las semanas 0, 2, 4…
 * Por cantidad se continúa hasta tener exactamente N; nunca se cuentan fechas
 * anteriores al inicio. Se corta en `TOPE_CITAS + 1` y a `TOPE_DIAS` días
 * (la validación usa ese exceso para avisar). Una configuración incompleta
 * devuelve [].
 * @param {Recurrencia} cfg
 * @returns {FechaCandidata[]}
 */
export function generarFechas(cfg) {
  const {
    inicio, intervaloSemanas, dias, horario, fin, duracionMin,
  } = cfg;
  if (!inicio || !(intervaloSemanas >= 1) || dias.length === 0) return [];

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

  const lunesInicial = lunesDe(inicio);
  /** @type {FechaCandidata[]} */
  const salida = [];
  for (let f = inicio; f <= limite && salida.length < maximo; f = sumarDias(f, 1)) {
    const diaIdx = diaSemanaIdx(f);
    if (!dias.includes(diaIdx)) continue;
    const semana = Math.floor(diffDias(lunesInicial, lunesDe(f)) / 7);
    if (semana % intervaloSemanas !== 0) continue;
    const hora = horaDelDia(horario, diaIdx);
    if (!hora) continue;
    salida.push({
      fecha: f, diaIdx, hora, horaFin: sumarMinutos(hora, duracionMin),
    });
  }
  return salida;
}

/** Cantidad de fechas candidatas (0 si la configuración es incompleta). */
export function contarFechas(/** @type {Recurrencia} */ cfg) {
  return generarFechas(cfg).length;
}

// @ts-check
// Festivos nacionales de Colombia (18 por año), calculados para cualquier año:
// no hay una lista fija que se quede vieja. Lógica pura, sin `new Date()` del
// reloj: solo aritmética de fechas en UTC, así no depende de la zona horaria.
//
// Reglas:
//  - Fijos: caen siempre en su fecha.
//  - Ley Emiliani (Ley 51 de 1983): se pasan al lunes siguiente si no caen en lunes.
//  - Pascua: Jueves y Viernes Santo fijos respecto a la Pascua; Ascensión,
//    Corpus Christi y Sagrado Corazón se pasan además al lunes (Emiliani).

/** @typedef {{ fecha: string, nombre: string }} Festivo */

const DIA_MS = 86400000;

/** @type {Array<[number, number, string]>} mes (1-12), día, nombre */
const FIJOS = [
  [1, 1, 'Año Nuevo'],
  [5, 1, 'Día del Trabajo'],
  [7, 20, 'Día de la Independencia'],
  [8, 7, 'Batalla de Boyacá'],
  [12, 8, 'Inmaculada Concepción'],
  [12, 25, 'Navidad'],
];

/** @type {Array<[number, number, string]>} */
const EMILIANI = [
  [1, 6, 'Día de los Reyes Magos'],
  [3, 19, 'Día de San José'],
  [6, 29, 'San Pedro y San Pablo'],
  [8, 15, 'Asunción de la Virgen'],
  [10, 12, 'Día de la Raza'],
  [11, 1, 'Todos los Santos'],
  [11, 11, 'Independencia de Cartagena'],
];

/** @type {Array<[number, boolean, string]>} días desde la Pascua, se pasa al lunes, nombre */
const PASCUA = [
  [-3, false, 'Jueves Santo'],
  [-2, false, 'Viernes Santo'],
  [39, true, 'Ascensión del Señor'],
  [60, true, 'Corpus Christi'],
  [68, true, 'Sagrado Corazón de Jesús'],
];

/**
 * Domingo de Pascua (algoritmo anónimo gregoriano), en ms UTC.
 * @param {number} anio
 */
function pascua(anio) {
  const a = anio % 19;
  const b = Math.floor(anio / 100);
  const c = anio % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31);
  const dia = ((h + l - 7 * m + 114) % 31) + 1;
  return Date.UTC(anio, mes - 1, dia);
}

/** @param {number} ms */
function alLunes(ms) {
  const dow = new Date(ms).getUTCDay(); // 0 = domingo, 1 = lunes
  const sumar = (8 - dow) % 7;
  return ms + sumar * DIA_MS;
}

/** @param {number} ms */
function iso(ms) {
  return new Date(ms).toISOString().slice(0, 10);
}

/** @type {Map<number, Festivo[]>} */
const cache = new Map();

/**
 * Los 18 festivos nacionales del año, ordenados por fecha.
 * @param {number} anio
 * @returns {Festivo[]}
 */
export function festivosDelAnio(anio) {
  const enCache = cache.get(anio);
  if (enCache) return enCache;
  /** @type {Array<{ ms: number, nombre: string }>} */
  const lista = [];
  for (const [mes, dia, nombre] of FIJOS) lista.push({ ms: Date.UTC(anio, mes - 1, dia), nombre });
  for (const [mes, dia, nombre] of EMILIANI) lista.push({ ms: alLunes(Date.UTC(anio, mes - 1, dia)), nombre });
  const p = pascua(anio);
  for (const [offset, mover, nombre] of PASCUA) {
    const ms = p + offset * DIA_MS;
    lista.push({ ms: mover ? alLunes(ms) : ms, nombre });
  }
  const resultado = lista.sort((x, y) => x.ms - y.ms).map((f) => ({ fecha: iso(f.ms), nombre: f.nombre }));
  cache.set(anio, resultado);
  return resultado;
}

/**
 * Nombre del festivo de esa fecha, o null si no es festivo. Si dos festivos
 * caen el mismo lunes (pasa, p. ej. 30 jun 2025), los nombres van unidos con " · ".
 * @param {string | undefined | null} fechaISO 'YYYY-MM-DD'
 * @returns {string | null}
 */
export function festivoDe(fechaISO) {
  if (typeof fechaISO !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(fechaISO)) return null;
  const anio = Number(fechaISO.slice(0, 4));
  const nombres = festivosDelAnio(anio).filter((f) => f.fecha === fechaISO).map((f) => f.nombre);
  return nombres.length ? nombres.join(' · ') : null;
}

/**
 * Fechas 'YYYY-MM-DD' de todos los festivos entre dos años (inclusive), sin repetir.
 * @param {number} desdeAnio
 * @param {number} hastaAnio
 * @returns {string[]}
 */
export function fechasFestivas(desdeAnio, hastaAnio) {
  /** @type {string[]} */
  const fechas = [];
  for (let a = desdeAnio; a <= hastaAnio; a++) fechas.push(...festivosDelAnio(a).map((f) => f.fecha));
  return [...new Set(fechas)];
}

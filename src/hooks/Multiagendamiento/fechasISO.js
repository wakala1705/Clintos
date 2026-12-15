// @ts-check
// Utilidades puras de fecha/hora del módulo Multiagendamiento. Todo en UTC
// para que el resultado no dependa de la zona horaria del navegador. Las
// fechas son 'YYYY-MM-DD' y las horas 'HH:mm'. Día de semana: 0 = lunes.

export const DIAS_NOMBRE = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
export const DIAS_CORTO = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];

/** @param {string} iso */
export function parseISO(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

/** @param {Date} date */
export function aISO(date) {
  return date.toISOString().slice(0, 10);
}

/** @param {string} iso @param {number} n */
export function sumarDias(iso, n) {
  const d = parseISO(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return aISO(d);
}

/** Días desde `a` hasta `b` (positivo si b es posterior). */
export function diffDias(/** @type {string} */ a, /** @type {string} */ b) {
  return Math.round((parseISO(b).getTime() - parseISO(a).getTime()) / 86400000);
}

/** 0 = lunes … 6 = domingo. */
export function diaSemanaIdx(/** @type {string} */ iso) {
  return (parseISO(iso).getUTCDay() + 6) % 7;
}

export function lunesDe(/** @type {string} */ iso) {
  return sumarDias(iso, -diaSemanaIdx(iso));
}

export function esISOValida(/** @type {unknown} */ s) {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && aISO(parseISO(s)) === s;
}

export function aMinutos(/** @type {string} */ hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

/** Horas cada `pasoMin` minutos entre `desde` y `hasta` (ambas incluidas), como opciones de FormSelect. */
export function opcionesHora(/** @type {number} */ pasoMin, desde = '00:00', hasta = '23:59') {
  /** @type {{ value: string, label: string }[]} */
  const opciones = [];
  for (let m = aMinutos(desde); m <= aMinutos(hasta); m += pasoMin) {
    const hhmm = sumarMinutos('00:00', m);
    opciones.push({ value: hhmm, label: hhmm });
  }
  return opciones;
}

export function sumarMinutos(/** @type {string} */ hhmm, /** @type {number} */ n) {
  const total = aMinutos(hhmm) + n;
  const h = Math.floor(total / 60) % 24;
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** 'DD.MES.AAAA' (ej. 15.DIC.2026). */
export function fechaLabel(/** @type {string} */ iso) {
  const [y, m, d] = iso.split('-');
  return `${d}.${MESES[Number(m) - 1]}.${y}`;
}

/** 'DD.MES.AAAA - HH:mm' (formato del proyecto para fecha con hora). */
export function fechaHoraLabel(/** @type {string} */ iso, /** @type {string} */ hhmm) {
  return `${fechaLabel(iso)} - ${hhmm}`;
}

/** Días del mes (`mes` 1–12). */
export function diasDelMes(/** @type {number} */ anio, /** @type {number} */ mes) {
  return new Date(Date.UTC(anio, mes, 0)).getUTCDate();
}

/** 'YYYY-MM-DD' de año/mes (1–12)/día. */
export function isoDe(/** @type {number} */ anio, /** @type {number} */ mes, /** @type {number} */ dia) {
  return `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

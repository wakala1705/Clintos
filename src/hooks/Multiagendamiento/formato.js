// @ts-check
import { DIAS_CORTO, DIAS_NOMBRE, fechaLabel, sumarMinutos } from './fechasISO.js';

export function moneda(/** @type {number} */ n) {
  return `$ ${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

/** [3,1] → 'martes y jueves' */
export function listaDias(/** @type {number[]} */ dias) {
  const nombres = [...dias].sort((a, b) => a - b).map((d) => DIAS_NOMBRE[d].toLowerCase());
  if (nombres.length <= 1) return nombres.join('');
  return `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}`;
}

export function textoFrecuencia(/** @type {number} */ n) {
  return n === 1 ? 'Cada semana' : `Cada ${n} semanas`;
}

/** '07:00 – 07:30' (común) o 'Mar 07:00 · Jue 14:00' (por día). */
/** @param {any} cfg */
export function textoHorario(cfg) {
  if (cfg.horario.modo === 'comun') {
    return cfg.horario.hora ? `${cfg.horario.hora} – ${sumarMinutos(cfg.horario.hora, cfg.duracionMin)}` : 'Sin hora';
  }
  return [...cfg.dias].sort((a, b) => a - b)
    .map((d) => `${DIAS_CORTO[d]} ${cfg.horario.horas?.[d] || '—'}`).join(' · ');
}

/** @param {any} cfg */
export function textoPeriodo(cfg) {
  if (cfg.fin.tipo === 'fecha') {
    return cfg.fin.hasta ? `del ${fechaLabel(cfg.inicio)} al ${fechaLabel(cfg.fin.hasta)}` : `desde el ${fechaLabel(cfg.inicio)}`;
  }
  return `desde el ${fechaLabel(cfg.inicio)} · ${cfg.fin.n} ${cfg.fin.n === 1 ? 'cita' : 'citas'}`;
}

/** [0,1,2,3,4] → 'Lun–Vie'; [0,2,4] → 'Lun, Mié, Vie'. */
export function rangoDias(/** @type {number[]} */ idxs) {
  const d = [...idxs].sort((a, b) => a - b);
  const consecutivos = d.every((x, i) => i === 0 || x === d[i - 1] + 1);
  if (d.length >= 3 && consecutivos) return `${DIAS_CORTO[d[0]]}–${DIAS_CORTO[d[d.length - 1]]}`;
  return d.map((x) => DIAS_CORTO[x]).join(', ');
}

/** Resumen del horario semanal de un profesional ("disponibilidad referencial"). */
/** @param {any} profesional */
export function disponibilidadReferencial(profesional) {
  /** @type {Map<string, number[]>} */
  const grupos = new Map();
  for (let d = 0; d < 7; d += 1) {
    /** @type {{inicio: string, fin: string}[]|undefined} */
    const bloques = profesional.horarioSemanal[d];
    if (!bloques?.length) continue;
    const clave = bloques.map((b) => `${b.inicio}–${b.fin}`).join(', ');
    grupos.set(clave, [...(grupos.get(clave) ?? []), d]);
  }
  return [...grupos].map(([clave, dias]) => `${rangoDias(dias)} ${clave}`).join(' · ');
}

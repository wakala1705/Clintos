// @ts-check
// Catálogo de servicios del wizard de Nueva cita (paso "Servicios
// contratados") y su filtro por especialidad. Vive aparte de
// legacy-nueva-cita.js para poder probarlo con node --test.
import { SPECIALTIES } from '../ProgramarCita/agendaMockData.js';

/**
 * @typedef {{ id: string, nombre: string, valor: number, soloPara?: string[] }} ServicioNC
 * `soloPara`: ids de SPECIALTIES que ofrecen el servicio. Sin `soloPara`, es
 * una consulta de especialista: la ven todas menos NO_ESPECIALISTAS.
 */

const CARDIOLOGIA = ['cardiologia', 'cardio-hemodinamica', 'cardio-pediatrica', 'cardiologia-infantil'];

/** Especialidades que no atienden consultas "por especialista". */
const NO_ESPECIALISTAS = ['medgen', 'fisioterapia'];

/** @type {ServicioNC[]} */
export const NC_SERVICIOS = [
  { id: '890302-98C', nombre: 'REVISION DE EXAMENES', valor: 0 },
  { id: '890302-99C', nombre: 'CONSULTA POSTQUIRURGICA', valor: 0 },
  { id: '881202C', nombre: 'ECOCARDIOGRAMA TRANSTORACICO', valor: 247400, soloPara: CARDIOLOGIA },
  { id: '895100C', nombre: 'ELECTROCARDIOGRAMA DE RITMO O DE SUPERFICIE', valor: 20384, soloPara: CARDIOLOGIA },
  { id: '890228C', nombre: 'CONSULTA DE PRIMERA VEZ POR ESPECIALISTA', valor: 250000 },
  { id: '890328C', nombre: 'CONSULTA DE CONTROL O DE SEGUIMIENTO', valor: 250000 },
  { id: '895101C', nombre: 'ELECTROCARDIOGRAMA DE RITMO O DE SUPERFICIE AMBULATORIO', valor: 256000, soloPara: CARDIOLOGIA },
  { id: '810100C', nombre: 'CONSULTA MEDICINA GENERAL', valor: 28500, soloPara: ['medgen'] },
  { id: '890211C', nombre: 'CONSULTA DE PRIMERA VEZ POR FISIOTERAPIA', valor: 45000, soloPara: ['fisioterapia'] },
  { id: '931000C', nombre: 'TERAPIA FISICA INTEGRAL (SESION)', valor: 42300, soloPara: ['fisioterapia'] },
];

/**
 * Servicios que ofrece una especialidad. Recibe el `codigo` de SPECIALTIES,
 * que es lo que guarda el wizard en NC.data.especialidadId.
 * @param {string | null | undefined} codigoEspecialidad
 * @returns {ServicioNC[]}
 */
export function serviciosDeEspecialidad(codigoEspecialidad) {
  const esp = SPECIALTIES.find((s) => s.codigo === codigoEspecialidad);
  if (!esp) return [];
  return NC_SERVICIOS.filter((s) => (s.soloPara ? s.soloPara.includes(esp.id) : !NO_ESPECIALISTAS.includes(esp.id)));
}

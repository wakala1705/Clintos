// @ts-check
// Datos SIMULADOS del prototipo de Multiagendamiento. Viven aparte de la
// lógica: para integrar un backend se reimplementa multiagendamientoService.js
// y este archivo deja de usarse. Todo es determinista y está diseñado para que
// los 5 escenarios de ESCENARIOS den siempre el mismo resultado.

import { fechasFestivas } from '../Festivos/festivosColombia.js';

/** Fecha de referencia fija del prototipo (escenarios reproducibles). */
export const HOY_DEMO = '2026-12-10';

/** Qué modalidades habilita la institución (spec §3). */
export const CONFIG_INSTITUCIONAL_INICIAL = {
  asignacion: { fija: true, automatica: true },
  horario: { comun: true, porDia: true },
};

/** Sin identidad real en la sesión: mock del usuario con permisos. */
export const USUARIO_ACTUAL = {
  id: 'usr-01',
  nombre: 'Camilo Grondona',
  rol: 'programacion',
  permisos: { multiagendamiento: true },
};

export const PACIENTES = [
  {
    id: 'pac-001', tipoDoc: 'CC', documento: '463.651.400', nombre: 'Carlos Eduardo Muñoz Sepúlveda',
    sexo: 'Masculino', edad: 58, aseguradora: 'EPS Contributivo', ciudad: 'Bogotá', celular: '310 842 9173', estado: 'activo',
  },
  {
    id: 'pac-002', tipoDoc: 'CC', documento: '52.874.119', nombre: 'María Fernanda Rojas Beltrán',
    sexo: 'Femenino', edad: 41, aseguradora: 'EPS Contributivo', ciudad: 'Bogotá', celular: '315 220 4481', estado: 'activo',
  },
  {
    id: 'pac-003', tipoDoc: 'CC', documento: '79.320.554', nombre: 'Luis Alberto Gómez Prada',
    sexo: 'Masculino', edad: 67, aseguradora: 'Subsidiado', ciudad: 'Soacha', celular: '320 771 0932', estado: 'inactivo',
  },
];

export const SEDE = '01 — Sede Norte';
export const AREA = 'Consulta Externa';

export const REGIMENES = [
  {
    id: 'CONTRIBUTIVO', nombre: 'Contributivo EPS',
    detalle: [['Administradora', 'EPS Contributivo (900.452.246)'], ['Tipo de afiliación', 'Cotizante'], ['Copago', 'Según categoría']],
  },
  {
    id: 'SUBSIDIADO', nombre: 'Subsidiado',
    detalle: [['Administradora', 'EPS Subsidiado (800.140.949)'], ['Tipo de afiliación', 'Beneficiario'], ['Copago', 'No aplica']],
  },
  {
    id: 'PARTICULAR', nombre: 'Particular',
    detalle: [['Administradora', 'Pago directo'], ['Tarifa', 'Institucional']],
  },
  {
    id: 'PREPAGADA', nombre: 'Medicina prepagada',
    detalle: [['Administradora', 'Plan complementario'], ['Copago', 'Según plan']],
  },
];

export const ESPECIALIDADES = [
  { id: 'MI', codigo: '1010', nombre: 'Medicina Interna' },
  { id: 'MG', codigo: '1001', nombre: 'Medicina General' },
  { id: 'CA', codigo: '1020', nombre: 'Cardiología' },
  { id: 'FT', codigo: '1040', nombre: 'Fisioterapia' }, // caso típico de recurrencia: sesiones de terapia
  { id: 'DE', codigo: '1030', nombre: 'Dermatología' }, // sin profesionales: demuestra el estado vacío
];

const bloque = (/** @type {string} */ inicio, /** @type {string} */ fin) => [{ inicio, fin }];
function semana(/** @type {number[]} */ dias, /** @type {string} */ inicio, /** @type {string} */ fin) {
  /** @type {Record<number, {inicio: string, fin: string}[]>} */
  const s = {};
  for (const d of dias) s[d] = bloque(inicio, fin);
  return s;
}

export const PROFESIONALES = [
  {
    id: 'med-ana', codigo: 'MED-0101', nombre: 'Dra. Ana Ruiz', especialidadId: 'MI', activo: true,
    recursoId: 'cons-1', consultorio: 'Consultorio 1', horarioSemanal: semana([0, 1, 2, 3, 4], '07:00', '12:00'),
  },
  {
    id: 'med-julian', codigo: 'MED-0102', nombre: 'Dr. Julián Torres', especialidadId: 'MI', activo: true,
    recursoId: 'cons-2', consultorio: 'Consultorio 2', horarioSemanal: { 1: bloque('07:00', '13:00'), 3: bloque('07:00', '17:00') },
  },
  {
    id: 'med-andres', codigo: 'MED-0103', nombre: 'Dr. Andrés Mejía', especialidadId: 'MI', activo: true,
    recursoId: 'cons-3', consultorio: 'Consultorio 3', horarioSemanal: semana([0, 2, 4], '13:00', '18:00'),
  },
  {
    id: 'med-laura', codigo: 'MED-0201', nombre: 'Dra. Laura Pineda', especialidadId: 'MG', activo: true,
    recursoId: 'cons-4', consultorio: 'Consultorio 4', horarioSemanal: semana([0, 1, 2, 3, 4], '07:00', '12:00'),
  },
  {
    id: 'med-sergio', codigo: 'MED-0202', nombre: 'Dr. Sergio Ortiz', especialidadId: 'MG', activo: true,
    recursoId: 'cons-5', consultorio: 'Consultorio 5', horarioSemanal: semana([0, 1, 2, 3, 4], '13:00', '18:00'),
  },
  {
    id: 'med-mateo', codigo: 'MED-0301', nombre: 'Dr. Mateo Vargas', especialidadId: 'CA', activo: true,
    recursoId: 'cons-6', consultorio: 'Consultorio 6', horarioSemanal: semana([1, 3], '08:00', '12:00'),
  },
  {
    id: 'ft-daniela', codigo: 'FT-0401', nombre: 'Ft. Daniela Cárdenas', especialidadId: 'FT', activo: true,
    recursoId: 'gim-1', consultorio: 'Gimnasio de rehabilitación 1', horarioSemanal: semana([0, 1, 2, 3, 4], '07:00', '13:00'),
  },
  {
    id: 'ft-felipe', codigo: 'FT-0402', nombre: 'Ft. Felipe Arango', especialidadId: 'FT', activo: true,
    recursoId: 'gim-2', consultorio: 'Gimnasio de rehabilitación 2', horarioSemanal: semana([0, 2, 4], '13:00', '18:00'),
  },
];

export const CONTRATOS = [
  { id: 'CT-0142', numero: '2026-0142', nombre: 'EPS Contributivo · Consulta externa especializada', regimenId: 'CONTRIBUTIVO', vigenciaHasta: '2027-12-31', vigente: true },
  { id: 'CT-0150', numero: '2025-0150', nombre: 'EPS Contributivo · Consulta externa (vencido)', regimenId: 'CONTRIBUTIVO', vigenciaHasta: '2026-06-30', vigente: false },
  { id: 'CT-0201', numero: '2026-0201', nombre: 'Subsidiado · Consulta externa', regimenId: 'SUBSIDIADO', vigenciaHasta: '2027-12-31', vigente: true },
  { id: 'CT-0301', numero: '2026-0301', nombre: 'Particular · Tarifa institucional', regimenId: 'PARTICULAR', vigenciaHasta: '2027-12-31', vigente: true },
  { id: 'CT-0401', numero: '2026-0401', nombre: 'Medicina prepagada · Plan complementario', regimenId: 'PREPAGADA', vigenciaHasta: '2027-12-31', vigente: true },
];

const TODOS_LOS_CONTRATOS = ['CT-0142', 'CT-0201', 'CT-0301', 'CT-0401'];
/** Especialidades que atienden consultas "por especialista". */
const ESPECIALISTAS = ['MI', 'CA', 'DE'];

/** Cada servicio se ofrece según el contrato (contratoIds) y la especialidad (especialidadIds). */
export const SERVICIOS = [
  { codigo: '890302C', nombre: 'Consulta de control por especialista', duracionMin: 30, tarifa: 68500, contratoIds: TODOS_LOS_CONTRATOS, especialidadIds: ESPECIALISTAS, multiagendamiento: true },
  { codigo: '890402C', nombre: 'Consulta de seguimiento por especialista', duracionMin: 45, tarifa: 74200, contratoIds: TODOS_LOS_CONTRATOS, especialidadIds: ESPECIALISTAS, multiagendamiento: true },
  { codigo: '890202C', nombre: 'Consulta de primera vez por especialista', duracionMin: 30, tarifa: 92000, contratoIds: TODOS_LOS_CONTRATOS, especialidadIds: ESPECIALISTAS, multiagendamiento: false },
  { codigo: '890301', nombre: 'Consulta de control por medicina general', duracionMin: 20, tarifa: 38900, contratoIds: TODOS_LOS_CONTRATOS, especialidadIds: ['MG'], multiagendamiento: true },
  { codigo: '931000', nombre: 'Terapia física integral (sesión)', duracionMin: 45, tarifa: 42300, contratoIds: TODOS_LOS_CONTRATOS, especialidadIds: ['FT'], multiagendamiento: true },
  { codigo: '897011', nombre: 'Procedimiento menor ambulatorio', duracionMin: 60, tarifa: 135000, contratoIds: ['CT-0142'], especialidadIds: ['MI', 'DE'], multiagendamiento: false },
];

/** Mismas opciones que el wizard actual de Nueva cita (NC_FINALIDADES). */
export const FINALIDADES = ['Primera vez', 'Control', 'Urgencia', 'Procedimiento', 'Valoración'];

/** Restricciones y ocupación de agenda (spec §5). Índice de día: 0 = lunes. */
export const AGENDA = {
  diasHabilitados: [0, 1, 2, 3, 4, 5],
  // Festivos nacionales calculados (no una lista fija): el año de HOY_DEMO y los
  // dos siguientes, para que una programación larga tampoco caiga en uno.
  festivos: fechasFestivas(Number(HOY_DEMO.slice(0, 4)), Number(HOY_DEMO.slice(0, 4)) + 2),
  restringidas: [{ fecha: '2027-01-19', motivo: 'Cierre administrativo de la sede' }],
  ausencias: [
    { profesionalId: 'med-julian', desde: '2026-12-28', hasta: '2027-01-06', motivo: 'Vacaciones' },
  ],
  citasOcupadas: [
    { profesionalId: 'med-ana', fecha: '2026-12-22', hora: '07:00', duracionMin: 30 },
    { profesionalId: 'med-julian', fecha: '2026-12-24', hora: '14:00', duracionMin: 30 },
    { profesionalId: 'med-andres', fecha: '2026-12-16', hora: '15:00', duracionMin: 30 },
  ],
  recursosOcupados: [
    { recursoId: 'cons-2', fecha: '2027-01-14', hora: '14:00', duracionMin: 60 },
  ],
  citasPaciente: [
    { pacienteId: 'pac-001', fecha: '2027-01-12', hora: '07:00', servicioCodigo: '890302C' },
  ],
};

/**
 * Escenarios demostrables (panel "Escenario de demo"). Resultados esperados
 * (verificados en __tests__/disponibilidad.test.mjs):
 *  - fija-comun:        8 de 8 disponibles (completa).
 *  - fija-por-dia:      7 disponibles / 7 conflictos (parcial), con 6 motivos distintos.
 *  - auto-completa:     8 de 8 (el 22/12 la Dra. Ruiz está ocupada y se asigna al Dr. Torres).
 *  - auto-parcial:      6 disponibles / 3 conflictos (festivos y un cupo ocupado).
 *  - sin-disponibilidad: 0 de 4 (el Dr. Mejía no atiende martes ni jueves).
 */
export const ESCENARIOS = [
  {
    id: 'fija-comun',
    titulo: 'Profesional fijo · horario común',
    descripcion: 'Dra. Ana Ruiz, martes y jueves a las 08:00, 8 citas. Disponibilidad completa.',
    asignacion: 'fija',
    profesionalId: 'med-ana',
    recurrencia: {
      inicio: '2026-12-15', intervaloSemanas: 1, dias: [1, 3],
      horario: { modo: 'comun', hora: '08:00' }, fin: { tipo: 'cantidad', n: 8 },
    },
  },
  {
    id: 'fija-por-dia',
    titulo: 'Profesional fijo · horario por día',
    descripcion: 'Dr. Julián Torres: martes 07:00 y jueves 14:00 hasta el 28.ENE.2027. Disponibilidad parcial.',
    asignacion: 'fija',
    profesionalId: 'med-julian',
    recurrencia: {
      inicio: '2026-12-15', intervaloSemanas: 1, dias: [1, 3],
      horario: { modo: 'por-dia', horas: { 1: '07:00', 3: '14:00' } }, fin: { tipo: 'fecha', hasta: '2027-01-28' },
    },
  },
  {
    id: 'auto-completa',
    titulo: 'Asignación automática · completa',
    descripcion: 'Martes y jueves a las 07:00, 8 citas. El sistema reparte entre los profesionales libres.',
    asignacion: 'automatica',
    profesionalId: null,
    recurrencia: {
      inicio: '2026-12-15', intervaloSemanas: 1, dias: [1, 3],
      horario: { modo: 'comun', hora: '07:00' }, fin: { tipo: 'cantidad', n: 8 },
    },
  },
  {
    id: 'auto-parcial',
    titulo: 'Asignación automática · parcial',
    descripcion: 'Lunes, miércoles y viernes a las 15:00, 9 citas. Hay festivos y un cupo ocupado.',
    asignacion: 'automatica',
    profesionalId: null,
    recurrencia: {
      inicio: '2026-12-14', intervaloSemanas: 1, dias: [0, 2, 4],
      horario: { modo: 'comun', hora: '15:00' }, fin: { tipo: 'cantidad', n: 9 },
    },
  },
  {
    id: 'sin-disponibilidad',
    titulo: 'Sin disponibilidad',
    descripcion: 'Dr. Andrés Mejía, martes y jueves 07:00: no atiende esos días. Ninguna fecha disponible.',
    asignacion: 'fija',
    profesionalId: 'med-andres',
    recurrencia: {
      inicio: '2026-12-15', intervaloSemanas: 1, dias: [1, 3],
      horario: { modo: 'comun', hora: '07:00' }, fin: { tipo: 'cantidad', n: 4 },
    },
  },
];

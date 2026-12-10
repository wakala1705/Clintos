// @ts-check
// Pasos del asistente (spec §3). `bloque` agrupa en el riel lateral.

export const BLOQUES = [
  { id: 1, label: 'Cobertura', sub: 'Régimen, especialidad, médico, contrato y servicio' },
  { id: 2, label: 'Programación', sub: 'Frecuencia, días, horarios y periodo' },
  { id: 3, label: 'Disponibilidad', sub: 'Validación de las fechas' },
  { id: 4, label: 'Confirmación', sub: 'Información de cita y resumen' },
];

export const PASOS = [
  { id: 'regimen', label: 'Régimen', titulo: 'Selecciona el régimen', subtitulo: 'Cobertura con la que se atenderá al paciente.', bloque: 1 },
  { id: 'especialidad', label: 'Especialidad', titulo: 'Selecciona la especialidad', subtitulo: 'Especialidades disponibles para el régimen elegido.', bloque: 1 },
  { id: 'medico', label: 'Médico', titulo: 'Asignación del profesional', subtitulo: 'Un profesional para todas las citas o asignación automática por fecha.', bloque: 1 },
  { id: 'contratacion', label: 'Contratación', titulo: 'Selecciona el contrato', subtitulo: 'Verifica el contexto y elige el contrato vigente.', bloque: 1 },
  { id: 'servicios', label: 'Servicio', titulo: 'Selecciona el servicio', subtitulo: 'Una programación admite un único servicio.', bloque: 1 },
  { id: 'recurrencia', label: 'Recurrencia', titulo: 'Configura la recurrencia', subtitulo: 'Define cuándo se repiten las citas.', bloque: 2 },
  { id: 'disponibilidad', label: 'Disponibilidad', titulo: 'Disponibilidad de las fechas', subtitulo: 'Revisa qué citas se pueden programar.', bloque: 3 },
  { id: 'informacion', label: 'Información de cita', titulo: 'Finalidad y teléfono de aviso', subtitulo: 'Se aplican a todas las citas de la programación.', bloque: 4 },
  { id: 'resumen', label: 'Resumen', titulo: 'Resumen de la programación', subtitulo: 'Revisa los datos antes de crear las citas.', bloque: 4 },
];

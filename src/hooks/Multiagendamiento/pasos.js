// @ts-check
// Pasos del asistente (spec §3). `bloque` agrupa en el riel lateral del
// WizardModal; mismos grupos que el wizard de Nueva cita (Cobertura con 5
// sub-pasos, Información de cita, Resumen) más los 2 propios: Recurrencia y
// Disponibilidad. `titulo`/`sub` de cada bloque se ven en el riel.

export const BLOQUES = [
  { id: 1, titulo: 'Seleccionar cobertura', sub: 'Régimen, especialidad, médico, contrato, servicio' },
  { id: 2, titulo: 'Recurrencia', sub: 'Frecuencia, días, horarios y periodo' },
  { id: 3, titulo: 'Disponibilidad', sub: 'Validación de las fechas' },
  { id: 4, titulo: 'Información de cita', sub: 'Finalidad y teléfono de aviso' },
  { id: 5, titulo: 'Resumen', sub: 'Confirmar y crear las citas' },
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
  { id: 'resumen', label: 'Resumen', titulo: 'Resumen de la programación', subtitulo: 'Revisa los datos antes de crear las citas.', bloque: 5 },
];

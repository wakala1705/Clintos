// Datos de ejemplo de Gestión de autorizaciones (tickets). Estáticos: la
// pantalla es solo diseño, sin backend. Para conectar la API real basta con
// reemplazar este módulo por una llamada y mantener la forma de los tickets.

export const ESTADO_LABEL = {
  'sin-asignar': 'Sin asignar',
  asignado: 'Asignado',
  'en-gestion': 'En gestión',
  anulado: 'Anulado',
};

// Tono de <Badge> por estado.
export const ESTADO_TONE = {
  'sin-asignar': 'neutral',
  asignado: 'info',
  'en-gestion': 'warn',
  anulado: 'danger',
};

export const CAUSA_OPTIONS = [
  { value: 'todos', label: 'Todas' },
  { value: 'sin-contrato', label: 'Sin contrato' },
  { value: 'requiere-autorizacion', label: 'Requiere autorización' },
];

export const CAUSA_LABEL = {
  'sin-contrato': { titulo: 'Sin contrato', detalle: 'Fuera de capitación' },
  'requiere-autorizacion': { titulo: 'Requiere autorización', detalle: 'Trámite previo EPS' },
};

// origen: AAUT = cita médica, OMEAUT = orden médica.
// vencido: SLA excedido. slaTexto: lo que se ve en la columna SLA (null = sin SLA).
export const TICKETS = [
  { id: '0200000008', origen: 'AAUT', estado: 'en-gestion', causa: 'requiere-autorizacion', paciente: 'Marcela Rojas Vélez', documento: '1020304050', servicio: '150410205 Consulta de control por especialista', codServicio: 'CT000364', eps: 'Sanitas EPS', codEps: '800251440', gestor: 'Médico de pruebas', gestorUsuario: 'MEDICOP', dias: 63, vencido: true, slaTexto: '49 d vencido' },
  { id: '0200000017', origen: 'OMEAUT', estado: 'sin-asignar', causa: 'sin-contrato', paciente: 'Frank Hernández', documento: '5462258', servicio: 'Abciximab 10 mg solución inyectable', codServicio: 'MX0000002NPBS', eps: 'Nueva EPS', codEps: '900156264', gestor: null, dias: 0, vencido: false, slaTexto: null },
  { id: '0200000016', origen: 'OMEAUT', estado: 'sin-asignar', causa: 'sin-contrato', paciente: 'Frank Hernández', documento: '5462258', servicio: 'Abciximab 10 mg solución inyectable', codServicio: 'MX0000002NPBS', eps: 'Nueva EPS', codEps: '900156264', gestor: null, dias: 0, vencido: false, slaTexto: null },
  { id: '0200000015', origen: 'OMEAUT', estado: 'sin-asignar', causa: 'sin-contrato', paciente: 'Frank Hernández', documento: '5462258', servicio: 'Abciximab 10 mg solución inyectable', codServicio: 'MX0000002NPBS', eps: 'Nueva EPS', codEps: '900156264', gestor: null, dias: 0, vencido: false, slaTexto: null },
  { id: '0200000014', origen: 'OMEAUT', estado: 'sin-asignar', causa: 'sin-contrato', paciente: 'Frank Hernández', documento: '5462258', servicio: 'Abciximab 10 mg solución inyectable', codServicio: 'MX0000002NPBS', eps: 'Nueva EPS', codEps: '900156264', gestor: null, dias: 0, vencido: false, slaTexto: null },
  { id: '0200000013', origen: 'OMEAUT', estado: 'sin-asignar', causa: 'sin-contrato', paciente: 'Frank Hernández', documento: '5462258', servicio: 'Abciximab 10 mg solución inyectable', codServicio: 'MX0000002NPBS', eps: 'Nueva EPS', codEps: '900156264', gestor: null, dias: 1, vencido: false, slaTexto: null },
  { id: '0200000012', origen: 'OMEAUT', estado: 'sin-asignar', causa: 'sin-contrato', paciente: 'Frank Hernández', documento: '5462258', servicio: 'Abemaciclib 150 mg tableta', codServicio: 'MX0001088PBS', eps: 'Nueva EPS', codEps: '900156264', gestor: null, dias: 1, vencido: false, slaTexto: null },
  { id: '0200000011', origen: 'OMEAUT', estado: 'asignado', causa: 'sin-contrato', paciente: 'Frank Hernández', documento: '5462258', servicio: 'Abemaciclib 150 mg tableta', codServicio: 'MX0001088PBS', eps: 'Nueva EPS', codEps: '900156264', gestor: 'Daniel Antonio Martínez García', gestorUsuario: 'PRUEBAS', dias: 1, vencido: false, slaTexto: '6 d' },
  { id: '0200000010', origen: 'AAUT', estado: 'sin-asignar', causa: 'requiere-autorizacion', paciente: 'Celestino Cranston', documento: '910623589', servicio: 'Tubo de recolección 3.5 ml ref. 241', codServicio: 'OCX-000000030', eps: 'Sanitas EPS', codEps: '800251440', gestor: null, dias: 62, vencido: false, slaTexto: null },
  { id: '0200000009', origen: 'AAUT', estado: 'anulado', causa: 'requiere-autorizacion', paciente: 'Marcela Rojas Vélez', documento: '1020304050', servicio: 'Aguja sin oliva de 2.0 x 400 mm', codServicio: 'CT002242', eps: 'Sanitas EPS', codEps: '800251440', gestor: 'Rafael', gestorUsuario: 'RAFAEL', dias: 63, vencido: true, slaTexto: '49 d vencido' },
];

export function normalize(s) {
  return String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

// ---------- Filtros de la bandeja ----------
// Un solo eje por control (sin duplicados entre chips y panel):
//   estado (chips y KPIs) · origen · causa · SLA · EPS · gestor · fechas (popover "Filtros").
// 'todos' es el valor inerte de cada eje. Los KPIs usan los mismos nombres de estado.
export const FILTROS_INICIALES = {
  query: '', estado: 'todos', origen: 'todos', causa: 'todos', sla: 'todos',
  eps: 'todos', gestor: 'todos', desde: '', hasta: '',
};

export const ESTADO_FILTER_OPTIONS = [
  { value: 'todos', label: 'Todos' },
  { value: 'sin-asignar', label: 'Por asignar' },
  { value: 'asignado', label: 'Asignados' },
  { value: 'en-gestion', label: 'En trámite EPS' },
  { value: 'anulado', label: 'Anulados' },
];

export const ORIGEN_OPTIONS = [
  { value: 'todos', label: 'Todos los orígenes' },
  { value: 'AAUT', label: 'Citas (AAUT)' },
  { value: 'OMEAUT', label: 'Órdenes médicas' },
  { value: 'MANUAL', label: 'Manual' },
];

export const CAUSA_FILTER_OPTIONS = CAUSA_OPTIONS.map((o) => (o.value === 'todos' ? { ...o, label: 'Todas las causas' } : o));

export const SLA_OPTIONS = [
  { value: 'todos', label: 'Todos los SLA' },
  { value: 'vencido', label: 'Vencido' },
  { value: 'en-plazo', label: 'En plazo' },
  { value: 'sin-sla', label: 'Sin SLA' },
];

const DIA_MS = 24 * 60 * 60 * 1000;
const HOY_FILTRO = Date.UTC(2026, 10, 5);

/** Fecha de creación 'YYYY-MM-DD' derivada de `dias` (mismo "hoy" fijo del mock). */
export function fechaCreacionIso(t) {
  return new Date(HOY_FILTRO - t.dias * DIA_MS).toISOString().slice(0, 10);
}

const slaDe = (t) => (t.vencido ? 'vencido' : (t.slaTexto ? 'en-plazo' : 'sin-sla'));

/** Cuántos filtros del popover "Filtros" (todo menos búsqueda y estado) hay aplicados. */
export function contarFiltrosAvanzados(f) {
  return [
    f.origen !== 'todos', f.causa !== 'todos', f.sla !== 'todos',
    f.eps !== 'todos', f.gestor !== 'todos', f.desde !== '' || f.hasta !== '',
  ].filter(Boolean).length;
}

/** Opciones de EPS y gestor derivadas de los tickets existentes. */
export function opcionesEps(tickets) {
  const map = new Map();
  tickets.forEach((t) => map.set(t.codEps, t.eps));
  return [{ value: 'todos', label: 'Todas las EPS' }, ...[...map].map(([value, label]) => ({ value, label }))];
}
export function opcionesGestor(tickets) {
  const map = new Map();
  tickets.forEach((t) => { if (t.gestorUsuario) map.set(t.gestorUsuario, t.gestor); });
  return [
    { value: 'todos', label: 'Todos los gestores' },
    { value: 'sin-gestor', label: 'Sin asignar' },
    ...[...map].map(([value, label]) => ({ value, label })),
  ];
}

/** Aplica los filtros a los tickets. `omitir='estado'` salta ese eje (para contar los chips). */
export function filtrarTickets(tickets, f, omitir) {
  const q = normalize(f.query);
  return tickets.filter((t) => {
    if (omitir !== 'estado' && f.estado !== 'todos' && t.estado !== f.estado) return false;
    if (f.origen !== 'todos' && t.origen !== f.origen) return false;
    if (f.causa !== 'todos' && t.causa !== f.causa) return false;
    if (f.sla !== 'todos' && slaDe(t) !== f.sla) return false;
    if (f.eps !== 'todos' && t.codEps !== f.eps) return false;
    if (f.gestor === 'sin-gestor' ? !!t.gestor : (f.gestor !== 'todos' && t.gestorUsuario !== f.gestor)) return false;
    if (f.desde || f.hasta) {
      const iso = fechaCreacionIso(t);
      if (f.desde && iso < f.desde) return false;
      if (f.hasta && iso > f.hasta) return false;
    }
    if (q) {
      const haystack = normalize([t.id, t.paciente, t.documento, t.eps, t.servicio, t.codServicio].join(' '));
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function calcularKpis(tickets) {
  return {
    porAsignar: tickets.filter((t) => t.estado === 'sin-asignar').length,
    asignados: tickets.filter((t) => t.estado === 'asignado').length,
    enTramite: tickets.filter((t) => t.estado === 'en-gestion').length,
    vencidos: tickets.filter((t) => t.vencido).length,
    cerradosHoy: 0,
  };
}

// ---------- Detalle de un ticket ----------
// "Hoy" fijo del mock (no se usa new Date() para que el render sea estable):
// los tickets guardan solo `dias` de antigüedad y el resto se deriva de ahí.
const HOY_UTC = Date.UTC(2026, 10, 5);
const MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
const pad = (n) => String(n).padStart(2, '0');

// Formato del proyecto: DD.MES.AAAA - HH:mm (la hora solo si se pasa).
export function formatFechaHora(ms, { conHora = true } = {}) {
  if (ms == null) return '—';
  const d = new Date(ms);
  const fecha = `${pad(d.getUTCDate())}.${MESES[d.getUTCMonth()]}.${d.getUTCFullYear()}`;
  return conHora ? `${fecha} - ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}` : fecha;
}

const MIN = 60 * 1000;
const DIA = 24 * 60 * MIN;

// Comentarios extra de ejemplo (solo para el ticket de la referencia).
const COMENTARIOS_EXTRA = {
  '0200000008': [
    { tipo: 'comentario', minutos: 47, texto: 'prueba comentario', autor: 'CLINTOS' },
    { tipo: 'comentario', minutos: 55, texto: 'comentario', autor: 'CLINTOS' },
  ],
};

export const BITACORA_TIPO = {
  sistema: { label: 'Sistema', tone: 'neutral' },
  comentario: { label: 'Comentario', tone: 'info' },
  asignacion: { label: 'Asignación', tone: 'warn' },
};

/** Arma el detalle completo de un ticket a partir de la fila de la bandeja. */
export function getDetalleTicket(t) {
  const creacion = HOY_UTC - t.dias * DIA + (7 * 60 + 53) * MIN;
  const slaDias = t.vencido ? 14 : (t.slaTexto ? 7 : null);
  const limiteSla = slaDias == null ? null : Date.UTC(
    new Date(creacion).getUTCFullYear(), new Date(creacion).getUTCMonth(), new Date(creacion).getUTCDate() + slaDias,
  );
  const asignado = t.gestor ? creacion + 55 * MIN : null;

  const bitacora = [
    {
      tipo: 'sistema',
      fecha: creacion,
      texto: t.origen === 'MANUAL' ? 'Ticket creado manualmente (nueva solicitud)' : `Ticket creado desde autorización nueva (${t.origen})`,
      autor: 'CLINTOS',
    },
    ...(t.motivo ? [{ tipo: 'comentario', fecha: creacion + MIN, texto: t.motivo, autor: 'CLINTOS' }] : []),
    ...(COMENTARIOS_EXTRA[t.id] || []).map((c) => ({ tipo: c.tipo, fecha: creacion + c.minutos * MIN, texto: c.texto, autor: c.autor })),
    ...(t.gestor ? [{ tipo: 'asignacion', fecha: asignado, texto: `Ticket asignado a ${t.gestor.toUpperCase()} (${t.gestorUsuario})`, autor: 'CLINTOS' }] : []),
  ].sort((a, b) => a.fecha - b.fecha);

  return {
    tipoDocumento: 'CC',
    area: '01',
    cantidad: 1,
    adjuntos: 0,
    creacion,
    limiteSla,
    asignado,
    bitacora,
  };
}

// ---------- Catálogos para crear un ticket ----------
export const EPS_OPTIONS = [
  { value: '800251440', label: 'Sanitas EPS' },
  { value: '900156264', label: 'Nueva EPS' },
  { value: '800088702', label: 'Sura EPS' },
  { value: '900226715', label: 'Coosalud EPS' },
];

export const TIPO_TEC_OPTIONS = [
  { value: 'medicamento', label: 'Medicamento' },
  { value: 'procedimiento', label: 'Procedimiento' },
  { value: 'insumo', label: 'Insumo / dispositivo' },
];

export const TIPO_AUTORIZACION_OPTIONS = [
  { value: 'ambulatoria', label: 'Ambulatoria' },
  { value: 'hospitalaria', label: 'Hospitalaria' },
  { value: 'urgencias', label: 'Urgencias' },
  { value: 'prorroga', label: 'Prórroga' },
];

// Servicios contratados (el mismo catálogo para todas las EPS en este mock).
export const SERVICIOS_CATALOGO = [
  { value: 'MX0000002NPBS', label: 'Abciximab 10 mg solución inyectable', tipoTec: 'medicamento' },
  { value: 'MX0001088PBS', label: 'Abemaciclib 150 mg tableta', tipoTec: 'medicamento' },
  { value: 'CT000364', label: '150410205 Consulta de control por especialista', tipoTec: 'procedimiento' },
  { value: 'CT002242', label: 'Aguja sin oliva de 2.0 x 400 mm', tipoTec: 'insumo' },
  { value: 'OCX-000000030', label: 'Tubo de recolección 3.5 ml ref. 241', tipoTec: 'insumo' },
];

// Pacientes conocidos por la búsqueda de "Nueva solicitud" (se derivan de la bandeja).
export function buscarPaciente(texto) {
  const q = normalize(texto).trim();
  if (!q) return null;
  const t = TICKETS.find((x) => normalize(x.paciente).includes(q) || x.documento.includes(q));
  return t ? { nombre: t.paciente, documento: t.documento, eps: t.eps, codEps: t.codEps } : null;
}

// Consecutivos de ejemplo para "Desde cita (AAUT)" / "Desde orden médica".
export const CITAS_MOCK = {
  '0200000123': { paciente: 'Marcela Rojas Vélez', documento: '1020304050', eps: 'Sanitas EPS', codEps: '800251440', servicio: '150410205 Consulta de control por especialista', codServicio: 'CT000364' },
};
export const ORDENES_MOCK = {
  '45678': { paciente: 'Frank Hernández', documento: '5462258', eps: 'Nueva EPS', codEps: '900156264', servicio: 'Abemaciclib 150 mg tableta', codServicio: 'MX0001088PBS' },
};

export function siguienteIdTicket(tickets) {
  const max = tickets.reduce((m, t) => Math.max(m, Number(t.id)), 0);
  return String(max + 1).padStart(10, '0');
}

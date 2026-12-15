import test from 'node:test';
import assert from 'node:assert/strict';
import { citasParaGrilla, primeraCitaParaAgenda } from '../citasDeProgramaciones.js';

const cita = (n, fecha, profesionalId = 'med-ana', hora = '08:00', horaFin = '08:30') => ({
  id: `PRG-2026-0001-C0${n}`, programacionId: 'PRG-2026-0001', pacienteId: 'pac-001',
  pacienteNombre: 'Carlos Eduardo Muñoz Sepúlveda', servicioCodigo: '890302C',
  servicioNombre: 'Consulta de control por especialista', profesionalId, profesionalNombre: 'x',
  fecha, hora, horaFin, estado: 'Programada',
});

function instantanea(citas, finalidad = 'Control') {
  return {
    secuencia: 1,
    claves: {},
    programaciones: {
      'PRG-2026-0001': {
        id: 'PRG-2026-0001', paciente: { id: 'pac-001', nombre: 'Carlos', documento: 'CC 463.651.400' },
        informacion: { finalidad, telefono: '3108429173' }, creadoEn: '2026-12-10',
        citaIds: citas.map((c) => c.id),
      },
    },
    citas: Object.fromEntries(citas.map((c) => [c.id, c])),
  };
}

// Semana del lunes 14 al viernes 18 de diciembre de 2026.
const SEMANA = ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18'];

test('traduce las citas de la semana visible al formato de la grilla', () => {
  const inst = instantanea([cita(1, '2026-12-15'), cita(2, '2026-12-17', 'med-ana', '08:00', '08:45'), cita(3, '2026-12-22')]);
  const r = citasParaGrilla(inst, SEMANA);
  assert.equal(r.length, 2);
  assert.deepEqual(r[0], {
    id: 'PRG-2026-0001-C01', doctorId: 'd1', day: 1, start: '08:00', duration: 1, duracionMin: 30,
    patient: 'Carlos Eduardo Muñoz Sepúlveda', doc: 'CC 463.651.400', eps: '—', tipo: 'control',
    estado: 'agendada', motivo: 'Consulta de control por especialista',
    servicio: 'Consulta de control por especialista', telefonoAviso: '3108429173',
    fechaSolicitud: '10/12/2026', consecutivo: 'PRG-2026-0001-C01', programacionId: 'PRG-2026-0001',
    ordenEnProgramacion: { n: 1, total: 3 },
  });
  assert.equal(r[1].day, 3);
  assert.equal(r[1].duracionMin, 45);
  assert.deepEqual(r[1].ordenEnProgramacion, { n: 2, total: 3 });
});

test('omite sábados y profesionales sin traducción', () => {
  const inst = instantanea([cita(1, '2026-12-19'), cita(2, '2026-12-15', 'med-inexistente')]);
  assert.deepEqual(citasParaGrilla(inst, SEMANA), []);
});

test('finalidad → tipo de la grilla', () => {
  const tipo = (f) => citasParaGrilla(instantanea([cita(1, '2026-12-15')], f), SEMANA)[0].tipo;
  assert.equal(tipo('Primera vez'), 'primera');
  assert.equal(tipo('Urgencia'), 'urgencia');
  assert.equal(tipo('Control'), 'control');
  assert.equal(tipo('Procedimiento'), 'control');
  assert.equal(tipo(''), 'control');
});

test('traduce los 6 profesionales de Multiagendamiento', () => {
  const ids = ['med-ana', 'med-julian', 'med-andres', 'med-laura', 'med-sergio', 'med-mateo'];
  const inst = instantanea(ids.map((p, i) => cita(i + 1, '2026-12-15', p)));
  assert.deepEqual(citasParaGrilla(inst, SEMANA).map((a) => a.doctorId), ['d1', 'd2', 'd6', 'd11', 'd12', 'd13']);
});

test('primeraCitaParaAgenda: primera cita traducible, con su especialidad', () => {
  const inst = instantanea([cita(1, '2026-12-15', 'med-inexistente'), cita(2, '2026-12-17', 'med-laura')]);
  assert.deepEqual(primeraCitaParaAgenda(inst, 'PRG-2026-0001'), { fecha: '2026-12-17', doctorId: 'd11', especialidadId: 'medgen' });
  assert.equal(primeraCitaParaAgenda(inst, 'PRG-9999-0001'), null);
  assert.equal(primeraCitaParaAgenda(instantanea([cita(1, '2026-12-15', 'med-inexistente')]), 'PRG-2026-0001'), null);
});

test('primeraCitaParaAgenda: salta sábados y domingos (la grilla solo muestra lunes a viernes)', () => {
  const inst = instantanea([cita(1, '2026-12-19', 'med-laura'), cita(2, '2026-12-20', 'med-laura'), cita(3, '2026-12-22', 'med-laura')]);
  assert.equal(primeraCitaParaAgenda(inst, 'PRG-2026-0001')?.fecha, '2026-12-22');
  const soloSabado = instantanea([cita(1, '2026-12-19', 'med-laura')]);
  assert.equal(primeraCitaParaAgenda(soloSabado, 'PRG-2026-0001'), null);
});

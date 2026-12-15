import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HOY_DEMO, CONFIG_INSTITUCIONAL_INICIAL, USUARIO_ACTUAL, PACIENTES, REGIMENES,
  ESPECIALIDADES, PROFESIONALES, CONTRATOS, SERVICIOS, FINALIDADES, AGENDA, ESCENARIOS,
} from '../mockMultiagendamiento.js';
import { generarFechas } from '../recurrencia.js';
import { esISOValida } from '../fechasISO.js';

test('tamaños de los datos base', () => {
  assert.equal(ESCENARIOS.length, 5);
  assert.equal(PROFESIONALES.length, 8);
  assert.equal(ESPECIALIDADES.length, 5);
  assert.equal(SERVICIOS.length, 6);
  assert.equal(PACIENTES.length, 3);
  assert.equal(REGIMENES.length, 4);
  assert.equal(CONTRATOS.length, 5);
  assert.equal(FINALIDADES.length, 5);
});

test('fecha de referencia y configuración institucional', () => {
  assert.equal(HOY_DEMO, '2026-12-10');
  assert.deepEqual(CONFIG_INSTITUCIONAL_INICIAL, {
    asignacion: { fija: true, automatica: true },
    horario: { comun: true, porDia: true },
  });
});

test('usuario actual con permiso de multiagendamiento', () => {
  assert.equal(USUARIO_ACTUAL.id, 'usr-01');
  assert.equal(USUARIO_ACTUAL.rol, 'programacion');
  assert.equal(USUARIO_ACTUAL.permisos.multiagendamiento, true);
});

test('cada profesional tiene la forma exigida y un id de recurso único', () => {
  const recursos = new Set(PROFESIONALES.map((p) => p.recursoId));
  assert.equal(recursos.size, PROFESIONALES.length);
  for (const p of PROFESIONALES) {
    assert.equal(typeof p.id, 'string');
    assert.equal(typeof p.codigo, 'string');
    assert.equal(typeof p.nombre, 'string');
    assert.equal(typeof p.activo, 'boolean');
    assert.ok(ESPECIALIDADES.some((e) => e.id === p.especialidadId), `especialidad de ${p.id}`);
    assert.equal(typeof p.consultorio, 'string');
    for (const [dia, bloques] of Object.entries(p.horarioSemanal)) {
      assert.ok(Number(dia) >= 0 && Number(dia) <= 6, `índice de día de ${p.id}`);
      for (const b of bloques) {
        assert.match(b.inicio, /^\d{2}:\d{2}$/);
        assert.match(b.fin, /^\d{2}:\d{2}$/);
        assert.ok(b.inicio < b.fin, `bloque ${b.inicio}-${b.fin} de ${p.id}`);
      }
    }
  }
});

test('la especialidad DE no tiene profesionales (estado vacío)', () => {
  assert.equal(PROFESIONALES.filter((p) => p.especialidadId === 'DE').length, 0);
});

test('servicios: contratos y especialidades existentes, tarifa positiva', () => {
  const contratoIds = new Set(CONTRATOS.map((c) => c.id));
  const especialidadIds = new Set(ESPECIALIDADES.map((e) => e.id));
  for (const s of SERVICIOS) {
    assert.ok(s.especialidadIds.length > 0, `${s.codigo} sin especialidad`);
    for (const id of s.especialidadIds) assert.ok(especialidadIds.has(id), `${s.codigo} -> ${id}`);
    assert.ok(s.tarifa > 0);
    assert.ok(s.duracionMin > 0);
    for (const id of s.contratoIds) assert.ok(contratoIds.has(id), `${s.codigo} -> ${id}`);
  }
});

test('fechas de la agenda son ISO válidas', () => {
  for (const f of [...AGENDA.festivos, ...AGENDA.restringidas.map((r) => r.fecha)]) {
    assert.ok(esISOValida(f), f);
  }
  for (const a of AGENDA.ausencias) {
    assert.ok(esISOValida(a.desde) && esISOValida(a.hasta), a.motivo);
  }
});

test('cada escenario referencia una configuración de asignación válida', () => {
  const ids = new Set(ESCENARIOS.map((e) => e.id));
  assert.equal(ids.size, ESCENARIOS.length, 'ids únicos');
  for (const e of ESCENARIOS) {
    assert.ok(['fija', 'automatica'].includes(e.asignacion), e.id);
    if (e.asignacion === 'fija') {
      assert.ok(PROFESIONALES.some((p) => p.id === e.profesionalId), `${e.id} profesional`);
    } else {
      assert.equal(e.profesionalId, null, e.id);
    }
    assert.ok(esISOValida(e.recurrencia.inicio), e.id);
  }
});

test('candidatos generados por la recurrencia de cada escenario', () => {
  const esperado = {
    'fija-comun': 8,
    'fija-por-dia': 14, // martes y jueves del 15.DIC.2026 al 28.ENE.2027
    'auto-completa': 8,
    'auto-parcial': 9,
    'sin-disponibilidad': 4,
  };
  for (const e of ESCENARIOS) {
    const r = e.recurrencia;
    const cfg = {
      inicio: r.inicio,
      intervaloSemanas: r.intervaloSemanas,
      dias: r.dias,
      horario: r.horario,
      fin: r.fin,
      duracionMin: 30,
    };
    assert.equal(generarFechas(cfg).length, esperado[e.id], e.id);
  }
});

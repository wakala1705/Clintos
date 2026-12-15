import test from 'node:test';
import assert from 'node:assert/strict';
import {
  disponibilidadReferencial, listaDias, moneda, rangoDias, textoDias, textoFrecuencia, textoHorario, textoPeriodo,
} from '../formato.js';
import { PROFESIONALES } from '../mockMultiagendamiento.js';

const prof = (id) => PROFESIONALES.find((p) => p.id === id);

test('moneda separa miles con punto', () => {
  assert.equal(moneda(68500), '$ 68.500');
  assert.equal(moneda(1250000), '$ 1.250.000');
});

test('listaDias en lenguaje natural', () => {
  assert.equal(listaDias([3, 1]), 'martes y jueves');
  assert.equal(listaDias([0, 2, 4]), 'lunes, miércoles y viernes');
  assert.equal(listaDias([5]), 'sábado');
  assert.equal(listaDias([]), '');
});

test('textoFrecuencia', () => {
  assert.equal(textoFrecuencia(1), 'Cada semana');
  assert.equal(textoFrecuencia(2), 'Cada 2 semanas');
});

test('textoHorario común y por día', () => {
  const comun = { dias: [1, 3], horario: { modo: 'comun', hora: '07:00' }, duracionMin: 30 };
  assert.equal(textoHorario(comun), '07:00 – 07:30');
  const porDia = { dias: [3, 1], horario: { modo: 'por-dia', horas: { 1: '07:00', 3: '14:00' } }, duracionMin: 30 };
  assert.equal(textoHorario(porDia), 'Mar 07:00 · Jue 14:00');
});

test('textoPeriodo por fecha y por cantidad', () => {
  assert.equal(
    textoPeriodo({ inicio: '2026-12-15', fin: { tipo: 'fecha', hasta: '2027-03-15' } }),
    'del 15.DIC.2026 al 15.MAR.2027',
  );
  assert.equal(
    textoPeriodo({ inicio: '2026-12-15', fin: { tipo: 'cantidad', n: 8 } }),
    'desde el 15.DIC.2026 · 8 citas',
  );
});

test('rangoDias agrupa días consecutivos', () => {
  assert.equal(rangoDias([0, 1, 2, 3, 4]), 'Lun–Vie');
  assert.equal(rangoDias([0, 2, 4]), 'Lun, Mié, Vie');
  assert.equal(rangoDias([1]), 'Mar');
});

test('disponibilidadReferencial resume el horario semanal', () => {
  assert.equal(disponibilidadReferencial(prof('med-ana')), 'Lun–Vie 07:00–12:00');
  assert.equal(disponibilidadReferencial(prof('med-julian')), 'Mar 07:00–13:00 · Jue 07:00–17:00');
  assert.equal(disponibilidadReferencial(prof('med-andres')), 'Lun, Mié, Vie 13:00–18:00');
});

test('textoFrecuencia y textoDias por frecuencia', () => {
  const base = { intervaloSemanas: 1, dias: [1, 3] };
  assert.equal(textoFrecuencia({ ...base, intervaloSemanas: 2 }), 'Cada 2 semanas');
  assert.equal(textoFrecuencia({ ...base, frecuencia: 'diaria', intervaloDias: 1 }), 'Cada día');
  assert.equal(textoFrecuencia({ ...base, frecuencia: 'mensual', intervaloMeses: 3 }), 'Cada 3 meses');
  assert.equal(textoDias(base), 'martes y jueves');
  assert.equal(textoDias({ ...base, frecuencia: 'diaria', excluirFinDeSemana: false }), 'todos los días');
  assert.equal(textoDias({ ...base, frecuencia: 'diaria', excluirFinDeSemana: true }), 'días hábiles (lunes a viernes)');
  assert.equal(textoDias({ ...base, frecuencia: 'mensual', mensual: { modo: 'dia-mes', dia: 15 } }), 'el día 15');
  assert.equal(textoDias({ ...base, frecuencia: 'mensual', mensual: { modo: 'dia-mes', dia: 31 } }), 'el día 31 (o el último del mes)');
  assert.equal(textoDias({ ...base, frecuencia: 'mensual', mensual: { modo: 'dia-semana', ordinal: -1, diaSemana: 4 } }), 'el último viernes');
});

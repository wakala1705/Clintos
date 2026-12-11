import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aMinutos, diaSemanaIdx, diffDias, esISOValida, fechaHoraLabel, fechaLabel,
  lunesDe, opcionesHora, sumarDias, sumarMinutos,
} from '../fechasISO.js';

test('opcionesHora va de 06:00 a 20:00 cada 15 min, ambos extremos incluidos', () => {
  const horas = opcionesHora(15, '06:00', '20:00').map((o) => o.value);
  assert.equal(horas.length, 57);
  assert.equal(horas[0], '06:00');
  assert.equal(horas[1], '06:15');
  assert.equal(horas.at(-1), '20:00');
});

test('sumarDias cruza meses y años', () => {
  assert.equal(sumarDias('2026-12-30', 3), '2027-01-02');
  assert.equal(sumarDias('2027-03-01', -1), '2027-02-28');
});

test('diffDias cuenta días entre dos fechas', () => {
  assert.equal(diffDias('2026-12-15', '2027-03-15'), 90);
});

test('diaSemanaIdx: 0 = lunes … 6 = domingo', () => {
  assert.equal(diaSemanaIdx('2026-12-14'), 0); // lunes
  assert.equal(diaSemanaIdx('2026-12-15'), 1); // martes
  assert.equal(diaSemanaIdx('2026-12-20'), 6); // domingo
});

test('lunesDe devuelve el lunes de la semana', () => {
  assert.equal(lunesDe('2026-12-17'), '2026-12-14');
  assert.equal(lunesDe('2026-12-14'), '2026-12-14');
  assert.equal(lunesDe('2026-12-20'), '2026-12-14');
});

test('esISOValida rechaza fechas imposibles y formatos raros', () => {
  assert.equal(esISOValida('2026-12-15'), true);
  assert.equal(esISOValida('2026-02-30'), false);
  assert.equal(esISOValida('15/12/2026'), false);
  assert.equal(esISOValida(''), false);
});

test('aMinutos y sumarMinutos', () => {
  assert.equal(aMinutos('07:30'), 450);
  assert.equal(sumarMinutos('07:00', 30), '07:30');
  assert.equal(sumarMinutos('11:45', 30), '12:15');
});

test('etiquetas de fecha y fecha+hora', () => {
  assert.equal(fechaLabel('2026-12-15'), '15.DIC.2026');
  assert.equal(fechaHoraLabel('2026-08-21', '07:00'), '21.AGO.2026 - 07:00');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  contarFechas, generarFechas, recurrenciaVacia, TOPE_CITAS,
} from '../recurrencia.js';

const base = {
  inicio: '2026-12-15',
  intervaloSemanas: 1,
  dias: [1, 3], // martes y jueves
  horario: { modo: 'comun', hora: '07:00' },
  fin: { tipo: 'fecha', hasta: '2027-03-15' },
  duracionMin: 30,
};

test('caso de referencia: martes y jueves del 15/12/2026 al 15/03/2027', () => {
  const f = generarFechas(base);
  assert.equal(f.length, 26);
  assert.equal(f[0].fecha, '2026-12-15');
  assert.equal(f.at(-1).fecha, '2027-03-11');
  assert.deepEqual(f[0], { fecha: '2026-12-15', diaIdx: 1, hora: '07:00', horaFin: '07:30' });
  const ordenadas = [...f].sort((a, b) => a.fecha.localeCompare(b.fecha));
  assert.deepEqual(f, ordenadas);
  assert.ok(f.every((x) => x.diaIdx === 1 || x.diaIdx === 3));
});

test('la fecha final es inclusiva', () => {
  const f = generarFechas({ ...base, fin: { tipo: 'fecha', hasta: '2026-12-17' } });
  assert.deepEqual(f.map((x) => x.fecha), ['2026-12-15', '2026-12-17']);
});

test('por cantidad genera exactamente N fechas', () => {
  const f = generarFechas({ ...base, fin: { tipo: 'cantidad', n: 5 } });
  assert.deepEqual(f.map((x) => x.fecha), [
    '2026-12-15', '2026-12-17', '2026-12-22', '2026-12-24', '2026-12-29',
  ]);
});

test('por cantidad no cuenta fechas anteriores al inicio', () => {
  const f = generarFechas({ ...base, inicio: '2026-12-17', fin: { tipo: 'cantidad', n: 2 } });
  assert.deepEqual(f.map((x) => x.fecha), ['2026-12-17', '2026-12-22']);
});

test('intervalo de 2 semanas salta semanas alternas', () => {
  const f = generarFechas({ ...base, intervaloSemanas: 2, fin: { tipo: 'cantidad', n: 4 } });
  assert.deepEqual(f.map((x) => x.fecha), ['2026-12-15', '2026-12-17', '2026-12-29', '2026-12-31']);
});

test('horario por día asigna una hora distinta a cada día', () => {
  const f = generarFechas({
    ...base,
    horario: { modo: 'por-dia', horas: { 1: '07:00', 3: '14:00' } },
    fin: { tipo: 'cantidad', n: 3 },
  });
  assert.deepEqual(f.map((x) => [x.fecha, x.hora, x.horaFin]), [
    ['2026-12-15', '07:00', '07:30'],
    ['2026-12-17', '14:00', '14:30'],
    ['2026-12-22', '07:00', '07:30'],
  ]);
});

test('la duración del servicio define la hora de fin', () => {
  const [c] = generarFechas({ ...base, duracionMin: 45, fin: { tipo: 'cantidad', n: 1 } });
  assert.equal(c.horaFin, '07:45');
});

test('configuración incompleta devuelve lista vacía', () => {
  assert.deepEqual(generarFechas({ ...base, dias: [] }), []);
  assert.deepEqual(generarFechas({ ...base, intervaloSemanas: 0 }), []);
  assert.deepEqual(generarFechas({ ...base, fin: { tipo: 'fecha', hasta: '' } }), []);
  assert.deepEqual(generarFechas({ ...base, fin: { tipo: 'cantidad', n: 0 } }), []);
  assert.deepEqual(generarFechas({ ...base, horario: { modo: 'comun', hora: '' } }), []);
});

test('contarFechas coincide con generarFechas', () => {
  assert.equal(contarFechas(base), 26);
});

test('un periodo enorme se corta por el tope de seguridad', () => {
  const f = generarFechas({
    ...base,
    dias: [0, 1, 2, 3, 4, 5, 6],
    fin: { tipo: 'fecha', hasta: '2030-01-01' },
  });
  assert.equal(f.length, TOPE_CITAS + 1);
});

test('recurrenciaVacia parte sin días ni hora', () => {
  const r = recurrenciaVacia('2026-12-10');
  assert.equal(r.inicio, '2026-12-10');
  assert.deepEqual(r.dias, []);
  assert.equal(r.intervaloSemanas, 1);
  assert.equal(r.duracionMin, 30);
});

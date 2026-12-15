import test from 'node:test';
import assert from 'node:assert/strict';
import {
  contarFechas, fechaDelMes, frecuenciaDe, generarFechas, intervaloDe, recurrenciaVacia, TOPE_CITAS,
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

// ── Diaria ──
const diaria = {
  ...base, frecuencia: 'diaria', intervaloDias: 1, dias: [], excluirFinDeSemana: true, fin: { tipo: 'cantidad', n: 6 },
};

test('diaria excluyendo fines de semana: cada día hábil, no usa los días de atención', () => {
  // 15/12/2026 es martes: salta sábado 19 y domingo 20.
  assert.deepEqual(generarFechas(diaria).map((x) => x.fecha), [
    '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-21', '2026-12-22',
  ]);
});

test('diaria excluyendo fines de semana: el intervalo cuenta días hábiles', () => {
  const f = generarFechas({ ...diaria, intervaloDias: 2 });
  assert.deepEqual(f.map((x) => x.fecha), [
    '2026-12-15', '2026-12-17', '2026-12-21', '2026-12-23', '2026-12-25', '2026-12-29',
  ]);
});

test('diaria sin excluir: cada N días corridos', () => {
  const f = generarFechas({ ...diaria, intervaloDias: 2, excluirFinDeSemana: false, fin: { tipo: 'cantidad', n: 4 } });
  assert.deepEqual(f.map((x) => x.fecha), ['2026-12-15', '2026-12-17', '2026-12-19', '2026-12-21']);
});

test('diaria: inicio en sábado excluyendo fines de semana arranca el lunes', () => {
  const f = generarFechas({ ...diaria, inicio: '2026-12-19', fin: { tipo: 'cantidad', n: 1 } });
  assert.equal(f[0].fecha, '2026-12-21');
});

test('diaria: sin dato de exclusión se excluyen fines de semana; horario por día no aplica', () => {
  const { excluirFinDeSemana, ...sinDato } = diaria;
  assert.equal(excluirFinDeSemana, true);
  assert.equal(generarFechas({ ...sinDato, inicio: '2026-12-19', fin: { tipo: 'cantidad', n: 1 } })[0].fecha, '2026-12-21');
  assert.deepEqual(generarFechas({ ...diaria, horario: { modo: 'por-dia', horas: { 1: '07:00' } } }), []);
});

// ── Mensual ──
const mensual = {
  ...base, frecuencia: 'mensual', intervaloMeses: 1, dias: [], mensual: { modo: 'dia-mes', dia: 20 }, fin: { tipo: 'cantidad', n: 3 },
};

test('mensual: día fijo del mes', () => {
  assert.deepEqual(generarFechas(mensual).map((x) => x.fecha), ['2026-12-20', '2027-01-20', '2027-02-20']);
});

test('mensual: si el día del mes ya pasó en el mes inicial, arranca el mes siguiente', () => {
  const f = generarFechas({ ...mensual, mensual: { modo: 'dia-mes', dia: 10 } });
  assert.deepEqual(f.map((x) => x.fecha), ['2027-01-10', '2027-02-10', '2027-03-10']);
});

test('mensual: el día 31 cae en el último día de los meses cortos', () => {
  const f = generarFechas({ ...mensual, mensual: { modo: 'dia-mes', dia: 31 }, fin: { tipo: 'cantidad', n: 4 } });
  assert.deepEqual(f.map((x) => x.fecha), ['2026-12-31', '2027-01-31', '2027-02-28', '2027-03-31']);
});

test('mensual: cada 2 meses', () => {
  const f = generarFechas({ ...mensual, intervaloMeses: 2 });
  assert.deepEqual(f.map((x) => x.fecha), ['2026-12-20', '2027-02-20', '2027-04-20']);
});

test('mensual: N-ésimo día de la semana y el último', () => {
  const segundoMartes = generarFechas({ ...mensual, mensual: { modo: 'dia-semana', ordinal: 2, diaSemana: 1 } });
  assert.deepEqual(segundoMartes.map((x) => x.fecha), ['2027-01-12', '2027-02-09', '2027-03-09']);
  const ultimoViernes = generarFechas({ ...mensual, mensual: { modo: 'dia-semana', ordinal: -1, diaSemana: 4 } });
  assert.deepEqual(ultimoViernes.map((x) => x.fecha), ['2026-12-25', '2027-01-29', '2027-02-26']);
});

test('mensual: la fecha final corta y el horario por día no aplica', () => {
  const f = generarFechas({ ...mensual, fin: { tipo: 'fecha', hasta: '2027-02-19' } });
  assert.deepEqual(f.map((x) => x.fecha), ['2026-12-20', '2027-01-20']);
  assert.deepEqual(generarFechas({ ...mensual, horario: { modo: 'por-dia', horas: { 6: '07:00' } } }), []);
});

test('fechaDelMes', () => {
  assert.equal(fechaDelMes(2027, 2, { modo: 'dia-mes', dia: 30 }), '2027-02-28');
  assert.equal(fechaDelMes(2028, 2, { modo: 'dia-mes', dia: 30 }), '2028-02-29');
  assert.equal(fechaDelMes(2027, 1, { modo: 'dia-semana', ordinal: 1, diaSemana: 0 }), '2027-01-04');
  assert.equal(fechaDelMes(2027, 1, { modo: 'dia-semana', ordinal: 5, diaSemana: 0 }), null);
});

test('sin frecuencia (programaciones guardadas antes) se trata como semanal', () => {
  assert.equal(frecuenciaDe(base), 'semanal');
  assert.equal(intervaloDe({ ...base, intervaloSemanas: 3 }), 3);
});

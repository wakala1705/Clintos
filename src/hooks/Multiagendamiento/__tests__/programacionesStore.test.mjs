import test from 'node:test';
import assert from 'node:assert/strict';
import { crearStore } from '../programacionesStore.js';

const r = (fecha, estado, motivo = null, prof = { id: 'med-ana', nombre: 'Dra. Ana Ruiz' }) => ({
  fecha, diaIdx: 1, hora: '07:00', horaFin: '07:30', estado, profesional: estado === 'disponible' ? prof : null, motivo,
});

const entrada = (parche = {}) => ({
  clave: 'borr-1',
  paciente: { id: 'pac-001', nombre: 'Carlos Eduardo Muñoz Sepúlveda', documento: 'CC 463.651.400' },
  servicio: { codigo: '890302C', nombre: 'Consulta de control por especialista' },
  asignacion: { modo: 'fija', profesional: { id: 'med-ana', nombre: 'Dra. Ana Ruiz' } },
  recurrencia: { inicio: '2026-12-15' },
  informacion: { finalidad: 'Control', telefono: '3108429173' },
  resultados: [r('2026-12-15', 'disponible'), r('2026-12-17', 'conflicto', 'fuera-horario'), r('2026-12-22', 'disponible')],
  creadoEn: '2026-12-10',
  anio: '2026',
  ...parche,
});

test('crea una cita independiente por cada fecha disponible y conserva los conflictos', () => {
  const s = crearStore();
  const { programacion, citas, reutilizada } = s.crear(entrada());
  assert.equal(reutilizada, false);
  assert.equal(programacion.id, 'PRG-2026-0001');
  assert.equal(programacion.solicitadas, 3);
  assert.equal(programacion.creadas, 2);
  assert.equal(programacion.omitidas, 1);
  assert.equal(programacion.primeraFecha, '2026-12-15');
  assert.equal(programacion.ultimaFecha, '2026-12-22');
  assert.deepEqual(programacion.conflictos, [{ fecha: '2026-12-17', hora: '07:00', motivo: 'fuera-horario' }]);
  assert.deepEqual(citas.map((c) => c.id), ['PRG-2026-0001-C01', 'PRG-2026-0001-C02']);
  assert.ok(citas.every((c) => c.programacionId === 'PRG-2026-0001' && c.estado === 'Programada'));
  assert.equal(citas[0].profesionalNombre, 'Dra. Ana Ruiz');
  assert.equal(citas[0].pacienteId, 'pac-001');
  assert.equal(citas[0].servicioCodigo, '890302C');
});

test('reintentar con la misma clave no duplica registros', () => {
  const s = crearStore();
  const a = s.crear(entrada());
  const b = s.crear(entrada());
  assert.equal(b.reutilizada, true);
  assert.equal(b.programacion.id, a.programacion.id);
  assert.equal(s.listar().length, 1);
  assert.equal(s.citasDe(a.programacion.id).length, 2);
});

test('claves distintas generan programaciones con consecutivos distintos', () => {
  const s = crearStore();
  s.crear(entrada());
  const { programacion } = s.crear(entrada({ clave: 'borr-2' }));
  assert.equal(programacion.id, 'PRG-2026-0002');
  assert.equal(s.listar().length, 2);
});

test('sin fechas disponibles no se crea nada', () => {
  const s = crearStore();
  assert.throws(() => s.crear(entrada({ resultados: [r('2026-12-15', 'conflicto', 'fuera-horario')] })), /No hay citas disponibles/);
  assert.equal(s.listar().length, 0);
});

test('obtener devuelve la programación y null si no existe', () => {
  const s = crearStore();
  const { programacion } = s.crear(entrada());
  assert.equal(s.obtener(programacion.id).id, programacion.id);
  assert.equal(s.obtener('PRG-0000'), null);
});

test('persiste en el storage y se rehidrata', () => {
  const mem = new Map();
  const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const a = crearStore(storage);
  a.crear(entrada());
  const b = crearStore(storage);
  assert.equal(b.listar().length, 1);
  assert.equal(b.citasDe('PRG-2026-0001').length, 2);
  assert.equal(b.crear(entrada()).reutilizada, true);
});

test('reiniciar vacía el store', () => {
  const s = crearStore();
  s.crear(entrada());
  s.reiniciar();
  assert.equal(s.listar().length, 0);
});

test('un storage con contenido corrupto se ignora', () => {
  const storage = { getItem: () => '{no-json', setItem: () => {} };
  assert.equal(crearStore(storage).listar().length, 0);
});

test('suscribir notifica en crear y reiniciar, no en crear reutilizada, y se puede desuscribir', () => {
  const s = crearStore();
  let llamadas = 0;
  const desuscribir = s.suscribir(() => { llamadas += 1; });
  s.crear(entrada());
  assert.equal(llamadas, 1);
  s.crear(entrada()); // misma clave → reutilizada, sin escritura
  assert.equal(llamadas, 1);
  s.reiniciar();
  assert.equal(llamadas, 2);
  desuscribir();
  s.crear(entrada());
  assert.equal(llamadas, 2);
});

test('instantanea es estable sin escrituras y cambia tras crear', () => {
  const s = crearStore();
  const a = s.instantanea();
  assert.equal(s.instantanea(), a);
  s.crear(entrada());
  const b = s.instantanea();
  assert.notEqual(b, a);
  assert.equal(Object.keys(b.citas).length, 2);
  assert.equal(s.instantanea(), b);
});

test('idPorClave devuelve el id de la programación creada con esa clave', () => {
  const s = crearStore();
  assert.equal(s.idPorClave('borr-1'), null);
  const { programacion } = s.crear(entrada());
  assert.equal(s.idPorClave('borr-1'), programacion.id);
});

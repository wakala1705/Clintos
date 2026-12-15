import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { borradorDeEscenario, borradorReducer } from '../borradorReducer.js';
import { PACIENTES } from '../mockMultiagendamiento.js';
import { firmaDisponibilidad } from '../validaciones.js';
import {
  borrarProgramaciones, buscarPacientes, claveBorrador, configurarServicio, confirmarProgramacion, listarCitasDeProgramacion,
  listarContratos, listarEspecialidades, listarProfesionales, listarServicios, obtenerProgramacion,
  reiniciarServicio, validarDisponibilidadServicio,
} from '../multiagendamientoService.js';

beforeEach(() => {
  configurarServicio({ latenciaMs: 0 });
  reiniciarServicio();
});

async function validado(id, parche = {}) {
  let b = borradorDeEscenario(id);
  b = { ...b, ...parche, demo: { ...b.demo, ...(parche.demo ?? {}) } };
  const { resultados, resumen } = await validarDisponibilidadServicio(b);
  return { ...b, disponibilidad: { firma: firmaDisponibilidad(b), resultados, resumen } };
}

test('buscarPacientes por documento y por nombre', async () => {
  assert.equal((await buscarPacientes('463651400')).length, 1);
  assert.equal((await buscarPacientes('463.651.400'))[0].id, 'pac-001');
  assert.equal((await buscarPacientes('rojas'))[0].id, 'pac-002');
  assert.deepEqual(await buscarPacientes('zzzz'), []);
});

test('catálogos: especialidades con conteo, profesionales, contratos vigentes y servicios', async () => {
  const esp = await listarEspecialidades('CONTRIBUTIVO');
  assert.equal(esp.find((e) => e.id === 'MI').profesionales, 3);
  assert.equal(esp.find((e) => e.id === 'DE').profesionales, 0);
  assert.equal(esp.find((e) => e.id === 'FT').profesionales, 2);
  const profs = await listarProfesionales('MI');
  assert.deepEqual(profs.map((p) => p.nombre), ['Dra. Ana Ruiz', 'Dr. Julián Torres', 'Dr. Andrés Mejía']);
  assert.match(profs[0].disponibilidad, /Lun–Vie 07:00–12:00/);
  const contratos = await listarContratos({ regimenId: 'CONTRIBUTIVO' });
  assert.deepEqual(contratos.map((c) => c.id), ['CT-0142']); // CT-0150 está vencido
  const servicios = await listarServicios('CT-0142', 'MI');
  assert.deepEqual(servicios.map((s) => s.codigo), ['890302C', '890402C', '890202C', '897011']);
});

test('listarServicios filtra por contrato y por especialidad', async () => {
  assert.deepEqual((await listarServicios('CT-0142', 'FT')).map((s) => s.codigo), ['931000']);
  assert.deepEqual((await listarServicios('CT-0142', 'MG')).map((s) => s.codigo), ['890301']);
  assert.deepEqual((await listarServicios('CT-0201', 'MI')).map((s) => s.codigo), ['890302C', '890402C', '890202C']);
  assert.ok(!(await listarServicios('CT-0142', 'CA')).some((s) => s.codigo === '931000'));
  assert.deepEqual(await listarServicios('CT-0142', 'XX'), []);
});

test('claveBorrador es estable para el mismo borrador y cambia si cambian los parámetros', () => {
  const b = borradorDeEscenario('fija-comun');
  assert.equal(claveBorrador(b), claveBorrador({ ...b, disponibilidad: null }));
  assert.notEqual(claveBorrador(b), claveBorrador(borradorReducer(b, { type: 'recurrencia', valor: { dias: [1] } })));
});

test('éxito completo: crea 8 citas y devuelve resultado "completo"', async () => {
  const b = await validado('fija-comun');
  const r = await confirmarProgramacion(b, { clave: claveBorrador(b) });
  assert.equal(r.tipo, 'creada');
  assert.equal(r.resultado, 'completo');
  assert.equal(r.programacion.id, 'PRG-2026-0001');
  assert.equal(r.programacion.creadas, 8);
  assert.equal(r.programacion.omitidas, 0);
  assert.equal(r.programacion.primeraFecha, '2026-12-15');
  assert.equal(r.programacion.ultimaFecha, '2027-01-07');
});

test('éxito parcial: crea 7 y omite 7 con su motivo', async () => {
  const b = await validado('fija-por-dia');
  const r = await confirmarProgramacion(b, { clave: claveBorrador(b) });
  assert.equal(r.tipo, 'creada');
  assert.equal(r.resultado, 'parcial');
  assert.equal(r.programacion.creadas, 7);
  assert.equal(r.programacion.omitidas, 7);
  assert.equal((await listarCitasDeProgramacion(r.programacion.id)).length, 7);
  assert.equal((await obtenerProgramacion(r.programacion.id)).conflictos.length, 7);
});

test('reintentar la misma programación no duplica citas', async () => {
  const b = await validado('fija-comun');
  const clave = claveBorrador(b);
  const a = await confirmarProgramacion(b, { clave });
  const c = await confirmarProgramacion(b, { clave });
  assert.equal(c.programacion.id, a.programacion.id);
  assert.equal(c.reutilizada, true);
  assert.equal((await listarCitasDeProgramacion(a.programacion.id)).length, 8);
});

test('cambio de disponibilidad: primero pide reconfirmar, luego crea con el resultado actualizado', async () => {
  const b = await validado('fija-comun', { demo: { cambioDisponibilidad: true } });
  const clave = claveBorrador(b);
  const r1 = await confirmarProgramacion(b, { clave });
  assert.equal(r1.tipo, 'cambio');
  assert.equal(r1.resumen.disponibles, 7);
  const b2 = { ...b, disponibilidad: { ...b.disponibilidad, resultados: r1.resultados, resumen: r1.resumen } };
  const r2 = await confirmarProgramacion(b2, { clave });
  assert.equal(r2.tipo, 'creada');
  assert.equal(r2.programacion.creadas, 7);
});

test('error de creación: no crea nada y el reintento sí crea', async () => {
  const b = await validado('fija-comun', { demo: { errorCreacion: true } });
  const clave = claveBorrador(b);
  const r1 = await confirmarProgramacion(b, { clave });
  assert.equal(r1.tipo, 'error');
  assert.equal(r1.reintentable, true);
  assert.equal(await obtenerProgramacion('PRG-2026-0001'), null);
  const r2 = await confirmarProgramacion(b, { clave });
  assert.equal(r2.tipo, 'creada');
});

test('sin disponibilidad no se puede crear', async () => {
  const b = await validado('sin-disponibilidad');
  const r = await confirmarProgramacion(b, { clave: claveBorrador(b) });
  assert.equal(r.tipo, 'cambio'); // la revalidación no coincide con lo esperado por la UI (0 disponibles)
});

test('una segunda programación del mismo paciente, fechas y servicio choca por cita duplicada', async () => {
  const b = await validado('fija-comun');
  const r = await confirmarProgramacion(b, { clave: claveBorrador(b) });
  assert.equal(r.tipo, 'creada');
  // Misma recurrencia a otra hora: otra clave, mismas fechas y servicio.
  let b2 = borradorDeEscenario('fija-comun');
  b2 = { ...b2, recurrencia: { ...b2.recurrencia, horario: { modo: 'comun', hora: '09:00' } } };
  const { resumen, resultados } = await validarDisponibilidadServicio(b2);
  assert.equal(resumen.disponibles, 0);
  assert.ok(resultados.every((x) => x.motivo === 'cita-duplicada'));
});

test('otro paciente con el mismo profesional y hora choca por profesional ocupado', async () => {
  const b = await validado('fija-comun');
  await confirmarProgramacion(b, { clave: claveBorrador(b) });
  const otro = { ...borradorDeEscenario('fija-comun'), paciente: PACIENTES[1] };
  const { resumen, resultados } = await validarDisponibilidadServicio(otro);
  assert.equal(resumen.disponibles, 0);
  assert.ok(resultados.every((x) => x.motivo === 'profesional-ocupado'));
});

test('reintentar con la misma clave tras crear no choca contra sus propias citas', async () => {
  const b = await validado('fija-comun');
  const clave = claveBorrador(b);
  const a = await confirmarProgramacion(b, { clave });
  const c = await confirmarProgramacion(b, { clave });
  assert.equal(c.tipo, 'creada');
  assert.equal(c.reutilizada, true);
  assert.equal(c.programacion.id, a.programacion.id);
});

test('borrarProgramaciones libera la agenda', async () => {
  const b = await validado('fija-comun');
  await confirmarProgramacion(b, { clave: claveBorrador(b) });
  borrarProgramaciones();
  const { resumen } = await validarDisponibilidadServicio(borradorDeEscenario('fija-comun'));
  assert.equal(resumen.disponibles, 8);
});

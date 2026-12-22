import test from 'node:test';
import assert from 'node:assert/strict';
import { crearDocumentos } from '../mockCatalogo.js';
import { calcularTotales } from '../calculos.js';
import {
  CAMPO_BUSQUEDA_OPTIONS, FILTROS_INICIALES, contarFiltrosAvanzados, estaVencido, filtrarDocumentos, hayFiltrosActivos, ordenarDocumentos, siguienteOrden,
} from '../filtros.js';

const HOY = '2026-12-01';
// Facturas de ejemplo armadas con el mismo HOY: el resultado no depende del reloj.
const DOCUMENTOS = crearDocumentos(HOY);
const f = (patch) => ({ ...FILTROS_INICIALES, ...patch });

test('sin filtros devuelve todo', () => {
  assert.equal(filtrarDocumentos(DOCUMENTOS, FILTROS_INICIALES, HOY).length, DOCUMENTOS.length);
});

test('busca por número', () => {
  const r = filtrarDocumentos(DOCUMENTOS, f({ campoBusqueda: 'numero', query: '01000759' }), HOY);
  assert.ok(r.length >= 1);
  assert.ok(r.every((d) => d.numero.includes('01000759')));
});

test('busca por tercero (id o razón social)', () => {
  const r = filtrarDocumentos(DOCUMENTOS, f({ campoBusqueda: 'tercero', query: '1067947228' }), HOY);
  assert.ok(r.length >= 1);
  assert.ok(r.every((d) => d.idTercero.includes('1067947228')));
});

test('busca por concepto sin importar tildes ni mayúsculas', () => {
  const r = filtrarDocumentos(DOCUMENTOS, f({ campoBusqueda: 'concepto', query: 'SERVICIOS publicos' }), HOY);
  assert.ok(r.length >= 1);
  assert.ok(r.every((d) => d.concepto.includes('Servicios Públicos')));
});

test('busca por sede', () => {
  const sede = DOCUMENTOS[0].sede;
  const r = filtrarDocumentos(DOCUMENTOS, f({ campoBusqueda: 'sede', query: sede }), HOY);
  assert.ok(r.length >= 1);
  assert.ok(r.every((d) => d.sede.includes(sede)));
});

test('el campo de búsqueda solo no cuenta como filtro activo', () => {
  assert.equal(hayFiltrosActivos(f({ campoBusqueda: 'sede' })), false);
});

test('el chip de estado solo no cuenta como filtro activo', () => {
  assert.equal(hayFiltrosActivos(f({ estado: 'contabilizado' })), false);
});

test('filtra por estado', () => {
  const r = filtrarDocumentos(DOCUMENTOS, f({ estado: 'borrador' }), HOY);
  assert.ok(r.length > 0 && r.every((d) => d.estado === 'borrador'));
});

test('el conteo de chips ignora el filtro de estado pero respeta el resto', () => {
  const base = filtrarDocumentos(DOCUMENTOS, f({ estado: 'borrador', anio: '2025' }), HOY, 'estado');
  assert.ok(base.every((d) => d.fecha.startsWith('2025')));
  assert.ok(base.some((d) => d.estado === 'contabilizado'));
});

test('filtra por año, pago electrónico y "del día"', () => {
  assert.ok(filtrarDocumentos(DOCUMENTOS, f({ anio: '2025' }), HOY).every((d) => d.fecha.startsWith('2025')));
  assert.ok(filtrarDocumentos(DOCUMENTOS, f({ pagoElectronico: 'si' }), HOY).every((d) => d.pagoElectronico));
  assert.ok(filtrarDocumentos(DOCUMENTOS, f({ pagoElectronico: 'no' }), HOY).every((d) => !d.pagoElectronico));
  assert.ok(filtrarDocumentos(DOCUMENTOS, f({ delDia: true }), HOY).every((d) => d.fecha === HOY));
});

test('cuenta filtros avanzados y detecta filtros activos', () => {
  assert.equal(contarFiltrosAvanzados(FILTROS_INICIALES), 0);
  assert.equal(contarFiltrosAvanzados(f({ anio: '2026', delDia: true })), 2);
  assert.equal(hayFiltrosActivos(FILTROS_INICIALES), false);
  assert.equal(hayFiltrosActivos(f({ query: 'x' })), true);
});

test('un documento vence según su fecha de vencimiento', () => {
  assert.equal(estaVencido({ vence: '2026-11-01', estado: 'contabilizado' }, HOY), true);
  assert.equal(estaVencido({ vence: '2026-11-01', estado: 'borrador' }, HOY), true);
  assert.equal(estaVencido({ vence: '2026-12-01', estado: 'contabilizado' }, HOY), false);
});

// "Buscar por" acota la búsqueda al campo elegido: el mismo texto da resultados distintos.
test('la búsqueda mira solo el campo elegido', () => {
  const { idTercero, noDocumento, razonSocial } = DOCUMENTOS[0];
  assert.equal(filtrarDocumentos(DOCUMENTOS, f({ campoBusqueda: 'numero', query: idTercero }), HOY).length, 0, 'Número no mira el tercero');
  assert.ok(filtrarDocumentos(DOCUMENTOS, f({ campoBusqueda: 'noDocumento', query: noDocumento }), HOY)
    .every((d) => d.noDocumento.includes(noDocumento)));
  assert.equal(filtrarDocumentos(DOCUMENTOS, f({ campoBusqueda: 'concepto', query: noDocumento }), HOY).length, 0);
  const porNombre = filtrarDocumentos(DOCUMENTOS, f({ campoBusqueda: 'tercero', query: razonSocial.slice(0, 8) }), HOY);
  assert.ok(porNombre.length >= 1 && porNombre.every((d) => d.razonSocial.startsWith(razonSocial.slice(0, 8))));
});

test('sede busca en la sede, no en el número', () => {
  const r = filtrarDocumentos(DOCUMENTOS, f({ campoBusqueda: 'sede', query: '0759' }), HOY);
  assert.equal(r.length, 0);
});

test('"Vencidas" deja solo las vencidas y cuenta como filtro activo', () => {
  const r = filtrarDocumentos(DOCUMENTOS, f({ vencidos: true }), HOY);
  assert.ok(r.length > 0 && r.every((d) => estaVencido(d, HOY)));
  assert.equal(hayFiltrosActivos(f({ vencidos: true })), true);
  assert.equal(filtrarDocumentos(DOCUMENTOS, f({ vencidos: true }), HOY, 'vencidos').length, DOCUMENTOS.length);
});

test('una anulada no está vencida', () => {
  assert.equal(estaVencido({ vence: '2026-11-01', estado: 'anulado' }, HOY), false);
});

test('el orden arranca en el sentido útil, se invierte y se quita', () => {
  assert.deepEqual(siguienteOrden(null, 'vence'), { campo: 'vence', dir: 'asc' });
  assert.deepEqual(siguienteOrden({ campo: 'vence', dir: 'asc' }, 'vence'), { campo: 'vence', dir: 'desc' });
  assert.equal(siguienteOrden({ campo: 'vence', dir: 'desc' }, 'vence'), null);
  assert.deepEqual(siguienteOrden(null, 'total'), { campo: 'total', dir: 'desc' });
  assert.deepEqual(siguienteOrden({ campo: 'total', dir: 'desc' }, 'vence'), { campo: 'vence', dir: 'asc' });
});

test('ordena por vencimiento y por total sin mutar la lista', () => {
  const copia = [...DOCUMENTOS];
  const porVence = ordenarDocumentos(DOCUMENTOS, { campo: 'vence', dir: 'asc' });
  assert.ok(porVence.every((d, i) => i === 0 || porVence[i - 1].vence <= d.vence));
  const porTotal = ordenarDocumentos(DOCUMENTOS, { campo: 'total', dir: 'desc' });
  const total = (d) => calcularTotales(d.items).total;
  assert.ok(porTotal.length === DOCUMENTOS.length && porTotal.every((d, i) => i === 0 || total(porTotal[i - 1]) >= total(d)));
  assert.deepEqual(DOCUMENTOS, copia);
  assert.equal(ordenarDocumentos(DOCUMENTOS, null), DOCUMENTOS);
});

// Por defecto busca por Número; "Todos los campos" (última opción) encuentra por proveedor o
// por el N° de su factura.
test('por defecto busca por número; "todos" busca en todos los campos', () => {
  assert.equal(FILTROS_INICIALES.campoBusqueda, 'numero');
  assert.equal(CAMPO_BUSQUEDA_OPTIONS.at(-1).value, 'todos');
  const { numero, noDocumento, razonSocial } = DOCUMENTOS[0];
  for (const query of [numero, noDocumento, razonSocial.slice(0, 8)]) {
    assert.ok(filtrarDocumentos(DOCUMENTOS, f({ query, campoBusqueda: 'todos' }), HOY).some((d) => d.numero === numero), query);
  }
});

test('una factura pagada no está vencida (anticipos y pagos cuentan)', () => {
  const item = { valorNeto: 1000, ivaPct: 0, descuento: 0, retefuentePct: 0, reteicaPct: 0, reteivaPct: 0, sobretasaPct: 0, autRet: false };
  const base = { vence: '2026-11-01', estado: 'contabilizado', items: [item] };
  assert.equal(estaVencido({ ...base, comprobantes: [{ numero: 'CE-1', total: 1000 }] }, HOY), false);
  assert.equal(estaVencido({ ...base, anticipos: [{ numero: 'AN-1', valor: 1000 }] }, HOY), false);
  assert.equal(estaVencido({ ...base, comprobantes: [{ numero: 'CE-1', total: 400 }] }, HOY), true, 'parcial sigue vencida');
});

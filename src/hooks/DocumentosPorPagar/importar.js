// Importación de documentos por pagar desde CSV — lógica pura (sin React), probada en
// __tests__/importar.test.mjs.
//
// Formato (plantilla descargable, ver plantillaCsv): una fila por ítem. Las filas con el
// mismo Id tercero + N° documento forman un solo documento, que entra como borrador con
// esos ítems; el total se calcula igual que al crearlo a mano (calculos.js).
//  - Separador coma o punto y coma (se detecta en la cabecera); UTF-8, con o sin BOM.
//  - Columnas por nombre, en cualquier orden (sin importar tildes ni mayúsculas).
//  - % IVA / % Retefuente / % Reteica / % Reteiva vacíos toman los del tercero, como en
//    el formulario de ítem; si vienen, deben ser uno de los porcentajes del catálogo.
//  - Un documento que ya existe (mismo tercero y N° documento) se omite; uno con algún
//    error no se importa. Nunca se pisa nada del catálogo.

import { calcularTotales } from './calculos.js';
import { formatMoneda, sumarDias } from './formato.js';
import {
  CAT_RETEICA, CAT_RETEIVA, GASTOS, TIPOS_IVA, TIPOS_RETEFUENTE,
  gastoPorCodigo, impuestosDeTercero, retencionesDeTercero, datosTercero,
} from './itemDocumento.js';
import { TIPO_DOC_OPTIONS, buscarTercero, siguienteNumero } from './nuevoDocumento.js';

/** Columnas de la plantilla, en orden. `req`: obligatoria en la cabecera y en cada fila. */
export const COLUMNAS_IMPORTAR = [
  { key: 'idTercero', label: 'Id tercero', req: true },
  { key: 'tipoDoc', label: 'Tipo de documento', req: true },
  { key: 'noDocumento', label: 'N° documento', req: true },
  { key: 'fecha', label: 'Fecha', req: true },
  { key: 'vence', label: 'Vence', req: true },
  { key: 'concepto', label: 'Concepto', req: true },
  { key: 'cCosto', label: 'C. costo', req: true },
  { key: 'codGasto', label: 'Cód. gasto', req: true },
  { key: 'valorNeto', label: 'Valor neto', req: true },
  { key: 'ivaPct', label: '% IVA', req: false },
  { key: 'descuento', label: 'Descuento', req: false },
  { key: 'retefuentePct', label: '% Retefuente', req: false },
  { key: 'reteicaPct', label: '% Reteica', req: false },
  { key: 'reteivaPct', label: '% Reteiva', req: false },
];

const normalizar = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const COLUMNA_POR_NOMBRE = Object.fromEntries(COLUMNAS_IMPORTAR.map((c) => [normalizar(c.label), c.key]));

// ---------- CSV ----------

/** Separador de la cabecera: el que más aparece fuera de comillas entre ',' y ';'. */
function detectarSeparador(texto) {
  const fin = texto.search(/\r?\n/);
  const cabecera = fin === -1 ? texto : texto.slice(0, fin);
  let comas = 0; let puntoComas = 0; let enComillas = false;
  for (const ch of cabecera) {
    if (ch === '"') enComillas = !enComillas;
    else if (!enComillas && ch === ',') comas += 1;
    else if (!enComillas && ch === ';') puntoComas += 1;
  }
  return puntoComas > comas ? ';' : ',';
}

/** Filas de celdas (RFC 4180: comillas dobles, "" escapadas, saltos de línea dentro de comillas). */
export function parsearCsv(texto) {
  const t = String(texto).replace(/^﻿/, '');
  const sep = detectarSeparador(t);
  const filas = [];
  let fila = []; let celda = ''; let enComillas = false;
  for (let i = 0; i < t.length; i += 1) {
    const ch = t[i];
    if (enComillas) {
      if (ch === '"' && t[i + 1] === '"') { celda += '"'; i += 1; }
      else if (ch === '"') enComillas = false;
      else celda += ch;
    } else if (ch === '"') enComillas = true;
    else if (ch === sep) { fila.push(celda); celda = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && t[i + 1] === '\n') i += 1;
      fila.push(celda); filas.push(fila); fila = []; celda = '';
    } else celda += ch;
  }
  if (celda !== '' || fila.length) { fila.push(celda); filas.push(fila); }
  return filas;
}

// ---------- Valores ----------

/**
 * '1.250.000,50' / '1250000.50' / '1250000,5' / '19%' → número; null si no se entiende.
 * Con '.' y ',' el último es el decimal; con solo '.', grupos de 3 = miles, salvo que
 * empiece por 0 ('0.966' = 0,966: así escribe Excel el % de reteica de la lista).
 */
export function parsearNumero(s) {
  let v = String(s ?? '').trim().replace(/[\s$%]/g, '');
  if (!v) return null;
  const ultPunto = v.lastIndexOf('.'); const ultComa = v.lastIndexOf(',');
  if (ultPunto !== -1 && ultComa !== -1) {
    v = ultComa > ultPunto ? v.replace(/\./g, '').replace(',', '.') : v.replace(/,/g, '');
  } else if (ultComa !== -1) {
    v = /^-?\d{1,3}(,\d{3})+$/.test(v) && (v.match(/,/g) || []).length > 1 ? v.replace(/,/g, '') : v.replace(',', '.');
  } else if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(v)) {
    v = v.replace(/\./g, '');
  }
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

const diasDelMes = (y, m) => [31, (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];

/** 'DD/MM/AAAA' (o con '-') o 'AAAA-MM-DD' → 'AAAA-MM-DD'; null si no es una fecha real. */
export function parsearFecha(s) {
  const v = String(s ?? '').trim();
  let y; let m; let d;
  let r = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (r) [, y, m, d] = r.map(Number);
  else {
    r = v.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
    if (!r) return null;
    [, d, m, y] = r.map(Number);
  }
  if (m < 1 || m > 12 || d < 1 || d > diasDelMes(y, m)) return null;
  const p = (n) => String(n).padStart(2, '0');
  return `${y}-${p(m)}-${p(d)}`;
}

/** Porcentaje permitido de un catálogo de tipos ({ '01': 19, ... }); null si no está. */
function pctPermitido(tipos, n) {
  return Object.values(tipos).find((p) => Math.abs(p - n) < 1e-9) ?? null;
}
const listaPct = (tipos) => Object.values(tipos).map((p) => `${String(p).replace('.', ',')}%`).join(', ');

const claveDoc = (idTercero, noDocumento) => `${String(idTercero).trim()}|${String(noDocumento).trim().toUpperCase()}`;

// ---------- Análisis ----------

const CAMPOS_DOC = [
  ['tipoDoc', 'Tipo de documento'], ['fecha', 'Fecha'], ['vence', 'Vence'], ['concepto', 'Concepto'], ['cCosto', 'C. costo'],
];

/** Lee una fila: { valores, errores } con los valores ya convertidos. */
function leerFila(celdas, indices, nFila) {
  const raw = Object.fromEntries(COLUMNAS_IMPORTAR.map((c) => [c.key, indices[c.key] === undefined ? '' : String(celdas[indices[c.key]] ?? '').trim()]));
  const errores = [];
  const err = (msg) => errores.push(`Fila ${nFila}: ${msg}`);

  for (const c of COLUMNAS_IMPORTAR) if (c.req && !raw[c.key]) err(`falta ${c.label}.`);

  const tercero = raw.idTercero ? buscarTercero(raw.idTercero) : null;
  if (raw.idTercero && !tercero) err(`no existe un tercero con id ${raw.idTercero}.`);

  const tipo = TIPO_DOC_OPTIONS.find((o) => normalizar(o.value) === normalizar(raw.tipoDoc));
  if (raw.tipoDoc && !tipo) err(`Tipo de documento "${raw.tipoDoc}" no válido (${TIPO_DOC_OPTIONS.map((o) => o.label).join(' o ')}).`);

  const fecha = raw.fecha ? parsearFecha(raw.fecha) : null;
  if (raw.fecha && !fecha) err(`Fecha "${raw.fecha}" no válida (usa DD/MM/AAAA).`);
  const vence = raw.vence ? parsearFecha(raw.vence) : null;
  if (raw.vence && !vence) err(`Vence "${raw.vence}" no válida (usa DD/MM/AAAA).`);
  if (fecha && vence && vence < fecha) err('Vence no puede ser anterior a la Fecha.');

  const gasto = raw.codGasto ? gastoPorCodigo(raw.codGasto) : null;
  if (raw.codGasto && !gasto) err(`no existe el código de gasto ${raw.codGasto}.`);

  const neto = raw.valorNeto ? parsearNumero(raw.valorNeto) : null;
  if (raw.valorNeto && (neto === null || neto <= 0)) err(`Valor neto "${raw.valorNeto}" debe ser un número mayor que cero.`);
  const descuento = raw.descuento ? parsearNumero(raw.descuento) : 0;
  if (descuento === null || descuento < 0) err(`Descuento "${raw.descuento}" no es un valor válido.`);
  else if (neto && descuento > neto) err('el Descuento no puede superar el Valor neto.');

  // Porcentajes: vacíos = los del tercero (mismos defaults que el formulario de ítem).
  const deTercero = tercero ? { ...impuestosDeTercero(tercero.id), ...retencionesDeTercero(datosTercero(tercero.id)) } : null;
  const pcts = {};
  for (const [key, label, tipos, codigoTercero] of [
    ['ivaPct', '% IVA', TIPOS_IVA, 'tipoIva'],
    ['retefuentePct', '% Retefuente', TIPOS_RETEFUENTE, 'tipoRtfn'],
    ['reteicaPct', '% Reteica', CAT_RETEICA, 'tipoReteica'],
    ['reteivaPct', '% Reteiva', CAT_RETEIVA, 'tipoReteiva'],
  ]) {
    if (!raw[key]) { pcts[key] = deTercero ? tipos[deTercero[codigoTercero]] ?? 0 : 0; continue; }
    const n = parsearNumero(raw[key]);
    const p = n === null ? null : pctPermitido(tipos, n);
    if (p === null) err(`${label} "${raw[key]}" no válido (${listaPct(tipos)}).`);
    else pcts[key] = p;
  }

  return {
    errores,
    valores: {
      idTercero: raw.idTercero,
      razonSocial: tercero?.razonSocial ?? '',
      autRet: tercero?.autorretenedor === 'Sí',
      tipoDoc: tipo?.value ?? raw.tipoDoc,
      noDocumento: raw.noDocumento,
      fecha: fecha ?? raw.fecha,
      vence: vence ?? raw.vence,
      concepto: raw.concepto,
      cCosto: raw.cCosto,
      gasto,
      valorNeto: neto ?? 0,
      descuento: descuento ?? 0,
      ...pcts,
    },
  };
}

function construirItemImportado(v, n) {
  return {
    item: n,
    codGasto: v.gasto?.codGasto ?? '',
    gasto: v.gasto?.gasto ?? '',
    cia: '01',
    diferido: false,
    cCosto: v.cCosto,
    egrCont: v.gasto?.egrCont ?? '',
    detalle: v.gasto?.gasto ?? '',
    naturaleza: v.gasto?.naturaleza ?? 1,
    valorNeto: v.valorNeto,
    ivaPct: v.ivaPct ?? 0,
    descuento: v.descuento,
    retefuentePct: v.retefuentePct ?? 0,
    retecreePct: 0,
    reteicaPct: v.reteicaPct ?? 0,
    reteivaPct: v.reteivaPct ?? 0,
    sobretasaPct: 0,
    autRet: v.autRet,
    codDiferido: '',
    noActivo: '',
    noAdicion: '',
    idTercero: v.idTercero,
    idImportacion: 'NA',
  };
}

/**
 * Analiza el CSV contra el catálogo actual, sin modificar nada.
 * @returns {{ error: string | null, documentos: Array<{
 *   clave: string, idTercero: string, razonSocial: string, tipoDoc: string, noDocumento: string,
 *   fecha: string, vence: string, concepto: string, cCosto: string, items: object[], total: number,
 *   estado: 'nuevo' | 'duplicado' | 'error', errores: string[], numeroExistente: string | null }> }}
 */
export function analizarImportacion(texto, existentes) {
  const filas = parsearCsv(texto);
  const vacia = (f) => f.every((c) => !String(c).trim());
  if (!filas.length || vacia(filas[0])) return { error: 'El archivo está vacío.', documentos: [] };

  const indices = {};
  filas[0].forEach((h, i) => {
    const key = COLUMNA_POR_NOMBRE[normalizar(h)];
    if (key && indices[key] === undefined) indices[key] = i;
  });
  const faltan = COLUMNAS_IMPORTAR.filter((c) => c.req && indices[c.key] === undefined).map((c) => c.label);
  if (faltan.length) {
    return { error: `Faltan columnas en la cabecera: ${faltan.join(', ')}. Descarga la plantilla para ver el formato.`, documentos: [] };
  }

  const porClave = new Map();
  const existentesPorClave = new Map(existentes.map((d) => [claveDoc(d.idTercero, d.noDocumento), d.numero]));

  filas.slice(1).forEach((celdas, i) => {
    if (vacia(celdas)) return;
    const nFila = i + 2;
    const { valores: v, errores } = leerFila(celdas, indices, nFila);
    const clave = claveDoc(v.idTercero, v.noDocumento);
    let doc = porClave.get(clave);
    if (!doc) {
      doc = {
        clave, idTercero: v.idTercero, razonSocial: v.razonSocial, tipoDoc: v.tipoDoc, noDocumento: v.noDocumento,
        fecha: v.fecha, vence: v.vence, concepto: v.concepto, cCosto: v.cCosto,
        filaInicial: nFila, filasItems: [], errores: [],
      };
      porClave.set(clave, doc);
    } else {
      // Los datos del encabezado deben coincidir en todas las filas del mismo documento.
      for (const [key, label] of CAMPOS_DOC) {
        if (normalizar(v[key]) !== normalizar(doc[key])) {
          errores.push(`Fila ${nFila}: ${label} distinto al de la fila ${doc.filaInicial} (mismo documento).`);
        }
      }
    }
    doc.errores.push(...errores);
    doc.filasItems.push(v);
  });

  if (!porClave.size) return { error: 'El archivo no tiene filas de datos.', documentos: [] };

  const documentos = [...porClave.values()].map(({ filaInicial, filasItems, ...d }) => {
    const items = filasItems.map((v, i) => construirItemImportado(v, i + 1));
    const numeroExistente = existentesPorClave.get(d.clave) ?? null;
    let estado = 'nuevo';
    if (d.errores.length) estado = 'error';
    else if (numeroExistente) estado = 'duplicado';
    return { ...d, items, total: calcularTotales(items).total, estado, numeroExistente };
  });
  return { error: null, documentos };
}

/** Borradores a agregar al catálogo (solo los 'nuevo'), con números consecutivos. */
export function construirImportados(documentos, existentes) {
  let siguiente = Number(siguienteNumero(existentes));
  return documentos.filter((d) => d.estado === 'nuevo').map((d) => {
    const numero = String(siguiente).padStart(10, '0');
    siguiente += 1;
    return {
      numero,
      fecha: d.fecha,
      cia: '01',
      sede: '01',
      cCosto: d.cCosto,
      idTercero: d.idTercero,
      razonSocial: d.razonSocial,
      anticipos: [],
      tipoDoc: d.tipoDoc,
      noDocumento: d.noDocumento,
      fechaDoc: d.fecha,
      retecree: '0',
      vence: d.vence,
      concepto: d.concepto,
      estado: 'borrador',
      pagoElectronico: false,
      conDocEquivalente: false,
      items: d.items.map((it) => ({ ...it })),
      comprobantes: [],
      cajaMenor: [],
      referencia: '',
      cuenta: '',
      inicioDepreciacion: '',
      idTerceroRtn: d.idTercero,
      razonSocialRtn: d.razonSocial,
      observaciones: '',
    };
  });
}

// ---------- Plantilla ----------

const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const fechaCsv = (iso) => iso.split('-').reverse().join('/');

/** Plantilla CSV (con BOM, mismo formato que Exportar) con 3 ítems de ejemplo en 2 documentos. */
export function plantillaCsv(hoy) {
  const fecha = fechaCsv(hoy);
  const vence = fechaCsv(sumarDias(hoy, 30));
  const insumos = GASTOS.find((g) => g.codGasto === '1010201');
  const papeleria = GASTOS.find((g) => g.codGasto === '1020301');
  const filas = [
    ['900123456', 'Factura', 'FE-50001', fecha, vence, 'Compra de insumos médicos', '01', insumos.codGasto, formatMoneda(1250000), '19', '', '2,5', '', ''],
    ['900123456', 'Factura', 'FE-50001', fecha, vence, 'Compra de insumos médicos', '01', insumos.codGasto, formatMoneda(480000), '19', formatMoneda(20000), '2,5', '', ''],
    ['830045678', 'Factura', 'PS-3400', fecha, vence, 'Papelería y útiles', '01', papeleria.codGasto, formatMoneda(320000), '', '', '', '', ''],
  ];
  return `﻿${[COLUMNAS_IMPORTAR.map((c) => c.label), ...filas].map((f) => f.map(esc).join(',')).join('\r\n')}`;
}

export const NOMBRE_PLANTILLA = 'plantilla-documentos-por-pagar.csv';

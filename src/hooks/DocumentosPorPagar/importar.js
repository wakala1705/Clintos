// Importación de documentos por pagar desde la plantilla de Excel — lógica pura (sin React),
// probada en __tests__/importar.test.mjs. El .xlsx lo lee leerXlsx.js; acá llegan sus hojas.
//
// Formato (plantilla en public/plantillas/, ver RUTA_PLANTILLA): dos hojas.
//  - "Encabezado": una fila por documento, con los campos del formulario Nuevo documento.
//  - "Detalle": una fila por ítem, con los campos del formulario Agregar ítem. Cada ítem se
//    une a su documento por Id tercero + N° documento.
// Columnas por nombre, en cualquier orden (sin importar tildes ni mayúsculas). Los documentos
// se arman con las mismas funciones que los formularios (aplicarTercero, construirDocumento,
// itemInicial, construirItem), así que un importado queda igual que uno creado a mano.
//  - % IVA / % Retefuente / % Reteica / % Reteiva vacíos toman los del tercero del ítem, como
//    en el formulario; si vienen, deben ser uno de los porcentajes del catálogo.
//  - Un documento que ya existe (mismo tercero y N° documento) se omite; uno con algún
//    error no se importa. Nunca se pisa nada del catálogo.

import { calcularTotales } from './calculos.js';
import {
  ACTIVOS, ADICIONES, CAT_RETEICA, CAT_RETEIVA, CODIGOS_DIFERIDO, GASTOS, IMPORTACIONES, TIPOS_IVA,
  TIPOS_RETEFUENTE, aplicarTerceroItem, construirItem, gastoPorCodigo, itemInicial,
} from './itemDocumento.js';
import {
  CONCEPTO_OPTIONS, CUENTA_OPTIONS, SEDE_FORM_OPTIONS, TIPO_DOC_OPTIONS, aplicarTercero,
  buscarTercero, claveDocumento, construirDocumento, formularioInicial, siguienteNumero,
} from './nuevoDocumento.js';

export const HOJA_ENCABEZADO = 'Encabezado';
export const HOJA_DETALLE = 'Detalle';
export const NOMBRE_PLANTILLA = 'plantilla-documentos-por-pagar.xlsx';
export const RUTA_PLANTILLA = `/plantillas/${NOMBRE_PLANTILLA}`;

/** Columnas de la hoja Encabezado, en el orden de la plantilla. `req`: obligatoria. */
export const COLUMNAS_ENCABEZADO = [
  { key: 'idSede', label: 'Id sede', req: true },
  { key: 'cCosto', label: 'Centro de costo', req: true },
  { key: 'fecha', label: 'Fecha', req: true },
  { key: 'inicioDepreciacion', label: 'Inicio depreciación', req: false },
  { key: 'concepto', label: 'Concepto', req: true },
  { key: 'referencia', label: 'Referencia', req: false },
  { key: 'cuenta', label: 'Cuenta', req: true },
  { key: 'idTercero', label: 'Id tercero', req: true },
  { key: 'retecree', label: '% retecree', req: false },
  { key: 'tipoDoc', label: 'Tipo de documento', req: true },
  { key: 'noDocumento', label: 'N° documento', req: true },
  { key: 'fechaDoc', label: 'Fecha doc.', req: true },
  { key: 'vence', label: 'Fecha vence', req: true },
  { key: 'pagoElectronico', label: 'Pago electrónico', req: false },
  { key: 'observaciones', label: 'Observaciones', req: false },
];

/** Columnas de la hoja Detalle, en el orden de la plantilla. */
export const COLUMNAS_DETALLE = [
  { key: 'idTercero', label: 'Id tercero', req: true },
  { key: 'noDocumento', label: 'N° documento', req: true },
  { key: 'cCosto', label: 'Centro de costo', req: true },
  { key: 'codGasto', label: 'Código gasto', req: true },
  { key: 'esDiferido', label: 'Es diferido', req: false },
  { key: 'codDiferido', label: 'Código diferido', req: false },
  { key: 'manejoActivoFijo', label: 'Manejo activo fijo', req: false },
  { key: 'noActivo', label: 'No. activo', req: false },
  { key: 'noAdicion', label: 'No. adición', req: false },
  { key: 'idTerceroItem', label: 'Id tercero ítem', req: false },
  { key: 'idImportacion', label: 'Id importación', req: false },
  { key: 'valorNeto', label: 'Valor neto', req: true },
  { key: 'descuento', label: 'Descuento', req: false },
  { key: 'ivaPct', label: '% IVA', req: false },
  { key: 'retefuentePct', label: '% Retefuente', req: false },
  { key: 'reteicaPct', label: '% Reteica', req: false },
  { key: 'reteivaPct', label: '% Reteiva', req: false },
];

export const normalizar = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

// ---------- Valores ----------

/** Celda → texto: números tal cual (ids, códigos), booleanos como Sí/No. */
export const aTexto = (v) => {
  if (typeof v === 'boolean') return v ? 'Sí' : 'No';
  return String(v ?? '').trim();
};

/**
 * '1.250.000,50' / '1250000.50' / '1250000,5' / '19%' / 19 → número; null si no se entiende.
 * Con '.' y ',' el último es el decimal; con solo '.', grupos de 3 = miles, salvo que
 * empiece por 0 ('0.966' = 0,966).
 */
export function parsearNumero(s) {
  if (typeof s === 'number') return Number.isFinite(s) ? s : null;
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
const p2 = (n) => String(n).padStart(2, '0');

/**
 * Fecha de Excel (número de serie, como la guarda una celda con formato de fecha),
 * 'DD/MM/AAAA' (o con '-') o 'AAAA-MM-DD' → 'AAAA-MM-DD'; null si no es una fecha real.
 */
export function parsearFecha(s) {
  if (typeof s === 'number') {
    if (!Number.isFinite(s) || s < 1) return null;
    // Excel cuenta un 29/02/1900 que no existió: por eso la base es 1899-12-30 (serie 61 = 1900-03-01).
    return new Date(Date.UTC(1899, 11, 30) + Math.floor(s) * 86400000).toISOString().slice(0, 10);
  }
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
  return `${y}-${p2(m)}-${p2(d)}`;
}

/** Sí/No (también x, 1, verdadero) → boolean; vacío = false; null si no se entiende. */
export function parsearSiNo(s) {
  if (typeof s === 'boolean') return s;
  const v = normalizar(aTexto(s));
  if (['', 'no', 'n', '0', 'false', 'falso'].includes(v)) return false;
  if (['si', 's', 'x', '1', 'true', 'verdadero'].includes(v)) return true;
  return null;
}

/** Valor de una lista de opciones ({ value, label }) que coincide con el texto, sin importar tildes ni mayúsculas. */
const enLista = (opciones, texto) => opciones.find((o) => normalizar(o.value) === normalizar(texto) || normalizar(o.label) === normalizar(texto))?.value ?? null;

/** Código del tipo de impuesto con ese porcentaje ({ '01': 19, ... }); null si no está. */
const codigoDePct = (tipos, n) => Object.keys(tipos).find((k) => Math.abs(tipos[k] - n) < 1e-9) ?? null;
const listaPct = (tipos) => [...new Set(Object.values(tipos))].map((p) => `${String(p).replace('.', ',')}%`).join(', ');
const listaValores = (opciones) => opciones.map((o) => o.value).join(', ');

// Misma regla que Nuevo documento para reconocer un documento que ya existe.
const claveDoc = (idTercero, noDocumento) => claveDocumento(aTexto(idTercero), aTexto(noDocumento));

// ---------- Hojas ----------

/** Busca la hoja por nombre y ubica sus columnas: { filas, indices } o { error }. */
function prepararHoja(hojas, nombre, columnas) {
  const hoja = hojas.find((h) => normalizar(h.nombre) === normalizar(nombre));
  if (!hoja) return { error: `El archivo no tiene la hoja "${nombre}". Descarga la plantilla para ver el formato.` };
  const indices = {};
  (hoja.filas[0] ?? []).forEach((h, i) => {
    const c = columnas.find((col) => normalizar(col.label) === normalizar(h));
    if (c && indices[c.key] === undefined) indices[c.key] = i;
  });
  const faltan = columnas.filter((c) => c.req && indices[c.key] === undefined).map((c) => c.label);
  if (faltan.length) return { error: `Faltan columnas en la hoja "${nombre}": ${faltan.join(', ')}. Descarga la plantilla para ver el formato.` };
  return { filas: hoja.filas, indices };
}

const filaVacia = (f) => f.every((c) => aTexto(c) === '');

/** Filas con datos: [{ nFila, celda(key) → valor crudo, texto(key) → string }]. */
function filasDe({ filas, indices }) {
  return filas.slice(1)
    .map((celdas, i) => ({ celdas, nFila: i + 2 }))
    .filter(({ celdas }) => !filaVacia(celdas))
    .map(({ celdas, nFila }) => {
      const celda = (key) => (indices[key] === undefined ? '' : celdas[indices[key]] ?? '');
      return { nFila, celda, texto: (key) => aTexto(celda(key)) };
    });
}

/** Lectores de una fila que acumulan sus errores con el prefijo "Hoja, fila N:". */
function lectores(f, hoja) {
  const errores = [];
  const err = (msg) => errores.push(`${hoja}, fila ${f.nFila}: ${msg}`);
  return {
    errores,
    err,
    lista(key, label, opciones) {
      const t = f.texto(key);
      if (!t) return '';
      const v = enLista(opciones, t);
      if (v === null) err(`${label} "${t}" no válido (${listaValores(opciones)}).`);
      return v ?? '';
    },
    fecha(key, label) {
      if (!f.texto(key)) return '';
      const v = parsearFecha(f.celda(key));
      if (!v) err(`${label} "${f.texto(key)}" no es una fecha válida (usa DD/MM/AAAA).`);
      return v ?? '';
    },
    siNo(key, label) {
      const v = parsearSiNo(f.celda(key));
      if (v === null) err(`${label} "${f.texto(key)}" debe ser Sí o No.`);
      return Boolean(v);
    },
  };
}

// ---------- Encabezado ----------

/** Formulario de Nuevo documento a partir de una fila de Encabezado. */
function leerEncabezado(f) {
  const { errores, err, lista, fecha, siNo } = lectores(f, HOJA_ENCABEZADO);
  for (const c of COLUMNAS_ENCABEZADO) if (c.req && !f.texto(c.key)) err(`falta ${c.label}.`);

  const idTercero = f.texto('idTercero');
  if (idTercero && !buscarTercero(idTercero)) err(`no existe un tercero con id ${idTercero}.`);

  const fechaReg = fecha('fecha', 'Fecha');
  const inicioDepreciacion = fecha('inicioDepreciacion', 'Inicio depreciación');
  const fechaDoc = fecha('fechaDoc', 'Fecha doc.');
  const vence = fecha('vence', 'Fecha vence');
  if (fechaDoc && vence && vence < fechaDoc) err('Fecha vence no puede ser anterior a Fecha doc.');
  if (fechaReg && inicioDepreciacion && inicioDepreciacion < fechaReg) err('Inicio depreciación no puede ser anterior a Fecha.');

  let retecree = '0';
  if (f.texto('retecree')) {
    const n = parsearNumero(f.celda('retecree'));
    if (n === null || n < 0 || n > 100) err(`% retecree "${f.texto('retecree')}" debe estar entre 0 y 100.`);
    else retecree = String(n);
  }

  let form = aplicarTercero(formularioInicial(fechaReg), idTercero);
  form = {
    ...form,
    idSede: lista('idSede', 'Id sede', SEDE_FORM_OPTIONS),
    cCosto: f.texto('cCosto'),
    fecha: fechaReg,
    inicioDepreciacion,
    concepto: lista('concepto', 'Concepto', CONCEPTO_OPTIONS),
    referencia: f.texto('referencia'),
    cuenta: lista('cuenta', 'Cuenta', CUENTA_OPTIONS),
    retecree,
    tipoDoc: lista('tipoDoc', 'Tipo de documento', TIPO_DOC_OPTIONS),
    noDocumento: f.texto('noDocumento'),
    fechaDoc,
    vence,
    pagoElectronico: siNo('pagoElectronico', 'Pago electrónico'),
    observaciones: f.texto('observaciones'),
  };
  return { form, errores };
}

// ---------- Detalle ----------

const PCTS = [
  ['ivaPct', '% IVA', TIPOS_IVA, 'tipoIva', 'IVA'],
  ['retefuentePct', '% Retefuente', TIPOS_RETEFUENTE, 'tipoRtfn', 'Retefuente'],
  ['reteicaPct', '% Reteica', CAT_RETEICA, 'tipoReteica', 'Reteica'],
  ['reteivaPct', '% Reteiva', CAT_RETEIVA, 'tipoReteiva', 'Reteiva'],
];

/** Formulario de Agregar ítem a partir de una fila de Detalle. `doc`: formulario de su documento. */
function leerItem(f, doc) {
  const { errores, err, lista, siNo } = lectores(f, HOJA_DETALLE);
  for (const c of COLUMNAS_DETALLE) if (c.req && !f.texto(c.key)) err(`falta ${c.label}.`);

  let form = itemInicial({ idTercero: doc.idTercero, sede: doc.idSede, cCosto: f.texto('cCosto') });
  const idTerceroItem = f.texto('idTerceroItem');
  if (idTerceroItem) {
    if (!buscarTercero(idTerceroItem)) err(`Id tercero ítem: no existe un tercero con id ${idTerceroItem}.`);
    else form = aplicarTerceroItem(form, idTerceroItem);
  }

  const codGasto = f.texto('codGasto');
  if (codGasto && !gastoPorCodigo(codGasto)) err(`no existe el Código gasto ${codGasto} (${GASTOS.map((g) => g.codGasto).join(', ')}).`);

  const esDiferido = siNo('esDiferido', 'Es diferido');
  const codDiferido = lista('codDiferido', 'Código diferido', CODIGOS_DIFERIDO);
  if (esDiferido && !f.texto('codDiferido')) err('falta Código diferido (Es diferido = Sí).');
  const manejoActivoFijo = siNo('manejoActivoFijo', 'Manejo activo fijo');
  const noActivo = lista('noActivo', 'No. activo', ACTIVOS);
  if (manejoActivoFijo && !f.texto('noActivo')) err('falta No. activo (Manejo activo fijo = Sí).');
  const noAdicion = lista('noAdicion', 'No. adición', ADICIONES);
  const idImportacion = lista('idImportacion', 'Id importación', IMPORTACIONES) || 'NA';

  const neto = f.texto('valorNeto') ? parsearNumero(f.celda('valorNeto')) : null;
  if (f.texto('valorNeto') && (neto === null || neto <= 0)) err(`Valor neto "${f.texto('valorNeto')}" debe ser un número mayor que cero.`);
  const descuento = f.texto('descuento') ? parsearNumero(f.celda('descuento')) : 0;
  if (descuento === null || descuento < 0) err(`Descuento "${f.texto('descuento')}" no es un valor válido.`);
  else if (neto && descuento > neto) err('el Descuento no puede superar el Valor neto.');

  // Porcentajes: vacíos = los del tercero (ya vienen en el formulario inicial). `delTercero`
  // los nombra, para que la vista previa avise qué % no venían en el archivo.
  const tipos = {};
  const delTercero = [];
  for (const [key, label, catalogo, campo, nombre] of PCTS) {
    if (!f.texto(key)) { delTercero.push(nombre); continue; }
    const n = parsearNumero(f.celda(key));
    const codigo = n === null ? null : codigoDePct(catalogo, n);
    if (codigo === null) err(`${label} "${f.texto(key)}" no válido (${listaPct(catalogo)}).`);
    else tipos[campo] = codigo;
  }

  form = {
    ...form,
    cCosto: f.texto('cCosto'),
    codGasto,
    esDiferido,
    codDiferido,
    manejoActivoFijo,
    noActivo,
    noAdicion,
    idImportacion,
    valorNeto: neto ? String(neto) : '',
    descuento: descuento ? String(descuento) : '',
    ...tipos,
  };
  return { form, errores, delTercero };
}

// ---------- Análisis ----------

/**
 * Analiza las hojas del libro (salida de leerXlsx) contra el catálogo actual, sin modificar nada.
 * @param {Array<{ nombre: string, filas: unknown[][] }>} hojas
 * @param {Array<{ numero: string, idTercero: string, noDocumento: string }>} existentes
 * @returns {{ error: string | null, documentos: Array<{
 *   clave: string, idTercero: string, razonSocial: string, tipoDoc: string, noDocumento: string,
 *   fecha: string, vence: string, form: object | null, nItems: number, items: object[],
 *   pctsDelTercero: string[][], fila: { hoja: string, n: number }, total: number,
 *   estado: 'nuevo' | 'duplicado' | 'error', errores: string[], numeroExistente: string | null }> }}
 */
export function analizarImportacion(hojas, existentes) {
  const enc = prepararHoja(hojas, HOJA_ENCABEZADO, COLUMNAS_ENCABEZADO);
  if (enc.error) return { error: enc.error, documentos: [] };
  const det = prepararHoja(hojas, HOJA_DETALLE, COLUMNAS_DETALLE);
  if (det.error) return { error: det.error, documentos: [] };

  const filasEnc = filasDe(enc);
  if (!filasEnc.length) return { error: `La hoja "${HOJA_ENCABEZADO}" no tiene facturas.`, documentos: [] };

  const porClave = new Map();
  for (const f of filasEnc) {
    const { form, errores } = leerEncabezado(f);
    const clave = claveDoc(form.idTercero, form.noDocumento);
    const previo = porClave.get(clave);
    if (previo) {
      previo.errores.push(`${HOJA_ENCABEZADO}, fila ${f.nFila}: la factura ${form.noDocumento} de este tercero ya está en la fila ${previo.nFila}.`);
    } else {
      porClave.set(clave, { clave, nFila: f.nFila, form, errores, items: [], delTercero: [] });
    }
  }

  for (const f of filasDe(det)) {
    const idTercero = f.texto('idTercero');
    const noDocumento = f.texto('noDocumento');
    const clave = claveDoc(idTercero, noDocumento);
    let doc = porClave.get(clave);
    if (!doc?.form) {
      // Ítem sin documento: se muestra como un documento con error para que se vea en la vista previa.
      if (!doc) {
        doc = {
          clave, form: null, idTercero, noDocumento, errores: [], items: [], delTercero: [],
          hoja: HOJA_DETALLE, nFila: f.nFila,
        };
        porClave.set(clave, doc);
      }
      doc.errores.push(`${HOJA_DETALLE}, fila ${f.nFila}: no hay una factura con Id tercero ${idTercero || '—'} y N° documento ${noDocumento || '—'} en la hoja ${HOJA_ENCABEZADO}.`);
      continue;
    }
    const { form, errores, delTercero } = leerItem(f, doc.form);
    doc.errores.push(...errores);
    doc.items.push(form);
    doc.delTercero.push(delTercero);
  }

  const existentesPorClave = new Map(existentes.map((d) => [claveDoc(d.idTercero, d.noDocumento), d.numero]));
  const documentos = [...porClave.values()].map((d) => {
    if (d.form && !d.items.length) d.errores.push(`${HOJA_ENCABEZADO}, fila ${d.nFila}: la factura no tiene ítems en la hoja ${HOJA_DETALLE}.`);
    const conErrores = d.errores.length > 0;
    const items = conErrores ? [] : d.items.map((form, i) => construirItem(form, i + 1));
    const numeroExistente = existentesPorClave.get(d.clave) ?? null;
    let estado = 'nuevo';
    if (conErrores) estado = 'error';
    else if (numeroExistente) estado = 'duplicado';
    return {
      clave: d.clave,
      idTercero: d.form?.idTercero ?? d.idTercero,
      razonSocial: d.form?.razonSocial ?? '',
      tipoDoc: d.form?.tipoDoc ?? '',
      noDocumento: d.form?.noDocumento ?? d.noDocumento,
      fecha: d.form?.fechaDoc ?? '',
      vence: d.form?.vence ?? '',
      form: d.form,
      nItems: d.items.length,
      items,
      pctsDelTercero: conErrores ? [] : d.delTercero,
      // Fila del Excel de donde sale: la de Encabezado; un ítem sin factura, su 1.ª fila de Detalle.
      fila: { hoja: d.hoja ?? HOJA_ENCABEZADO, n: d.nFila },
      total: calcularTotales(items).total,
      estado,
      errores: d.errores,
      numeroExistente,
    };
  });
  return { error: null, documentos };
}

const ORDEN_REVISION = { error: 0, duplicado: 1, nuevo: 2, 'nota-credito': 3 };

/**
 * Documentos de la vista previa en el orden en que hay que revisarlos: primero los que tienen
 * errores, luego los que ya existen, los que se importan y al final las notas crédito (reporte
 * DIAN). Estable (dentro de cada grupo se respeta el orden del archivo) y sin mutar la lista
 * recibida.
 * @template {{ estado: 'nuevo' | 'duplicado' | 'error' | 'nota-credito' }} T
 * @param {T[]} documentos
 * @returns {T[]}
 */
export function ordenarParaRevision(documentos) {
  return documentos
    .map((d, i) => ({ d, i }))
    .sort((a, b) => (ORDEN_REVISION[a.d.estado] - ORDEN_REVISION[b.d.estado]) || (a.i - b.i))
    .map(({ d }) => d);
}

/**
 * Valor total de lo que entra al catálogo (solo los 'nuevo'), redondeado a centavos.
 * @param {Array<{ estado: string, total: number }>} documentos
 */
export function totalAImportar(documentos) {
  const suma = documentos.filter((d) => d.estado === 'nuevo').reduce((s, d) => s + d.total, 0);
  return Math.round(suma * 100) / 100;
}

// ---------- Errores para corregir en Excel ----------

export const CABECERA_ERRORES = ['Hoja', 'Fila', 'Id tercero', 'N° documento', 'Tercero', 'Error'];

const escCsv = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

/** "Detalle, fila 6: falta X." → { hoja, fila, motivo } (los errores se arman así en `lectores`). */
function partirError(texto) {
  const m = /^([^,]+), fila (\d+): (.*)$/s.exec(texto);
  const motivo = m ? m[3] : texto;
  return {
    hoja: m ? m[1] : '',
    fila: m ? Number(m[2]) : 0,
    motivo: motivo.charAt(0).toUpperCase() + motivo.slice(1),
  };
}

/**
 * CSV (UTF-8 con BOM, mismo formato que exportar.js) con un error por fila, para corregir el
 * archivo en Excel: hoja y fila del error, la factura a la que pertenece y el motivo (sin el
 * prefijo "Hoja, fila N:", que ya va en sus columnas). Ordenado por hoja (Encabezado, Detalle)
 * y fila. Solo los documentos con errores: los que ya existen no se corrigen, se omiten.
 * @param {Array<{ estado: string, idTercero: string, noDocumento: string, razonSocial: string, errores: string[] }>} documentos
 */
export function erroresACsv(documentos) {
  const ordenHoja = (h) => [HOJA_ENCABEZADO, HOJA_DETALLE].indexOf(h) + 1 || 3;
  const filas = documentos
    .filter((d) => d.estado === 'error')
    .flatMap((d) => d.errores.map((e) => ({ d, ...partirError(e) })))
    .sort((a, b) => (ordenHoja(a.hoja) - ordenHoja(b.hoja)) || (a.fila - b.fila))
    .map(({ d, hoja, fila, motivo }) => [hoja, fila || '', d.idTercero, d.noDocumento, d.razonSocial, motivo]);
  return `\uFEFF${[CABECERA_ERRORES, ...filas].map((f) => f.map(escCsv).join(',')).join('\r\n')}`;
}

/** 'facturas diciembre.xlsx' → 'errores-facturas diciembre.csv' */
export function nombreArchivoErrores(nombreArchivo) {
  return `errores-${nombreArchivo.replace(/\.[^.]+$/, '')}.csv`;
}

/** Borradores a agregar al catálogo (solo los 'nuevo'), con números consecutivos. */
export function construirImportados(documentos, existentes) {
  let siguiente = Number(siguienteNumero(existentes));
  return documentos.filter((d) => d.estado === 'nuevo').map((d) => {
    const numero = String(siguiente).padStart(10, '0');
    siguiente += 1;
    return {
      ...construirDocumento(d.form, numero),
      // Del reporte DIAN: el CUFE identifica la factura electrónica (duplicados) y el origen
      // dice de dónde salió. La plantilla propia no los trae.
      ...(d.cufe ? { cufe: d.cufe, origen: 'dian' } : {}),
      items: d.items.map((it) => ({ ...it })),
    };
  });
}

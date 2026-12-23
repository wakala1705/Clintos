// Importación del reporte de documentos electrónicos de la DIAN (portal DIAN → documentos
// recibidos/emitidos, .xlsx de una hoja) — lógica pura, probada en __tests__/importarDian.test.mjs.
// Spec: docs/superpowers/specs/2026-12-23-importar-reporte-dian-design.md.
//
// Solo entran las facturas electrónicas RECIBIDAS. Cada una se arma con las mismas funciones
// que los formularios y devuelve el mismo shape de documento que analizarImportacion, así la
// vista previa, el CSV de errores y construirImportados sirven igual. El reporte trae solo
// totales: los ítems se calculan (gravado al 19 % = IVA ÷ 0,19; no gravado = el resto, con el
// INC) y lo que falta (sede, centro de costo, concepto, cuenta, gasto) sale de los
// predeterminados del tercero o, si no tiene, del lote elegido en el modal.
// La DIAN redondea el IVA (a veces por línea), así que IVA ÷ 0,19 puede desviarse del resto por
// centavos. Con IVA y sin INC, un residuo de hasta TOLERANCIA_BASE (+ o −) se toma como redondeo: la
// factura es 100 % gravada con base = Total − IVA, y si el IVA recalculado difiere del de la DIAN se
// deja una nota. Un residuo negativo mayor es error; con INC, el residuo positivo es no gravado.

import { calcularTotales, redondear } from './calculos.js';
import { formatMoneda, sumarDias } from './formato.js';
import { aTexto, normalizar, parsearFecha, parsearNumero } from './importar.js';
import { construirItem, itemInicial } from './itemDocumento.js';
import {
  PLAZO_DEFECTO, aplicarTercero, buscarTercero, claveDocumento, formularioInicial,
} from './nuevoDocumento.js';
import { predeterminadosDe } from './predeterminadosTercero.js';

/** Columnas del reporte que se usan (las demás se ignoran). */
export const COLUMNAS_DIAN = [
  { key: 'tipo', label: 'Tipo de documento', req: true },
  { key: 'cufe', label: 'CUFE/CUDE', req: true },
  { key: 'folio', label: 'Folio', req: true },
  { key: 'prefijo', label: 'Prefijo', req: true },
  { key: 'divisa', label: 'Divisa', req: false },
  { key: 'formaPago', label: 'Forma de Pago', req: true },
  { key: 'fechaEmision', label: 'Fecha Emisión', req: true },
  { key: 'nitEmisor', label: 'NIT Emisor', req: true },
  { key: 'nombreEmisor', label: 'Nombre Emisor', req: true },
  { key: 'iva', label: 'IVA', req: true },
  { key: 'inc', label: 'INC', req: true },
  { key: 'total', label: 'Total', req: true },
  { key: 'estado', label: 'Estado', req: true },
  { key: 'grupo', label: 'Grupo', req: true },
];
// Con estas en la 1.ª fila, la hoja es un reporte DIAN (aunque le falte alguna otra).
const MARCA = ['cufe', 'nitEmisor', 'prefijo', 'folio', 'grupo', 'total'];

const TIPO_FACTURA = 'facturaelectronica';
const TIPO_NOTA_CREDITO = 'notadecreditoelectronica';
const TIPO_EVENTO = 'applicationresponse';
const ESTADOS_ACEPTADOS = ['aprobado', 'aprobadoconnotificacion'];
const TARIFA_GRAVADA = 19;
const TOLERANCIA_BASE = 1; // pesos: la DIAN redondea el IVA (a veces por línea), así que IVA ÷ 0,19 puede pasarse del resto por centavos

/** Valores del lote: para las facturas cuyo tercero no tiene predeterminados. */
export const LOTE_VACIO = { idSede: '', cCosto: '', concepto: '', cuenta: '', codGasto: '' };

/** @param {Partial<typeof LOTE_VACIO> | null | undefined} lote */
export const loteCompleto = (lote) => Object.keys(LOTE_VACIO).every((k) => String(lote?.[k] ?? '').trim() !== '');

function indicesDe(titulos) {
  const indices = {};
  (titulos ?? []).forEach((h, i) => {
    const c = COLUMNAS_DIAN.find((col) => normalizar(col.label) === normalizar(h));
    if (c && indices[c.key] === undefined) indices[c.key] = i;
  });
  return indices;
}

const hojaDian = (hojas) => hojas.find((h) => {
  const indices = indicesDe(h.filas[0]);
  return MARCA.every((k) => indices[k] !== undefined);
}) ?? null;

/** ¿Es el reporte de documentos de la DIAN? (por las columnas de su 1.ª fila) */
export const esReporteDian = (hojas) => hojaDian(hojas) !== null;

/**
 * Reparte el total de la DIAN en base gravada al 19 % y resto no gravado. Como la DIAN redondea el
 * IVA, IVA ÷ 0,19 puede quedar a centavos del resto en cualquier sentido: con IVA y sin INC, un
 * residuo de hasta TOLERANCIA_BASE (+ o −) es redondeo y la factura es 100 % gravada (base = Total −
 * IVA). Con INC, un residuo positivo es no gravado de verdad; uno negativo dentro de la tolerancia
 * también topa la base.
 */
function partesDe(iva, inc, totalDian) {
  let baseGravada = iva > 0 ? redondear(iva / (TARIFA_GRAVADA / 100)) : 0;
  const residuo = redondear(totalDian - iva - baseGravada);
  const dentro = Math.abs(residuo) <= TOLERANCIA_BASE;
  if ((residuo < 0 && dentro) || (residuo > 0 && dentro && iva > 0 && inc === 0)) {
    baseGravada = redondear(totalDian - iva);
    return { baseGravada, noGravado: 0, residuo, incOmitido: residuo < 0 && inc > 0 };
  }
  return { baseGravada, noGravado: residuo, residuo, incOmitido: false };
}

/** Ítems de la factura a partir de sus totales (ver comentario del módulo). */
function itemsDe({ idTercero, noDocumento, iva, inc, totalDian, valores }) {
  const { baseGravada, noGravado } = partesDe(iva, inc, totalDian);
  const partes = [];
  if (baseGravada > 0) partes.push({ neto: baseGravada, tipoIva: '02', etiqueta: `gravado ${TARIFA_GRAVADA} %` });
  if (noGravado > 0) partes.push({ neto: noGravado, tipoIva: '00', etiqueta: 'no gravado' });
  return partes.map((p, i) => {
    // itemInicial trae del tercero los tipos de retefuente/reteica/reteiva; el IVA lo fija la parte.
    const form = {
      ...itemInicial({ idTercero, sede: valores.idSede, cCosto: valores.cCosto }),
      codGasto: valores.codGasto,
      valorNeto: String(p.neto),
      tipoIva: p.tipoIva,
    };
    return { ...construirItem(form, i + 1), detalle: `Según factura DIAN ${noDocumento} (${p.etiqueta})` };
  });
}

/**
 * Analiza el reporte DIAN contra el catálogo actual, sin modificar nada.
 * @param {Array<{ nombre: string, filas: unknown[][] }>} hojas salida de leerXlsx
 * @param {Array<{ numero: string, idTercero: string, noDocumento: string, cufe?: string }>} existentes
 * @param {typeof LOTE_VACIO} [lote]
 */
export function analizarDian(hojas, existentes, lote = LOTE_VACIO) {
  const hoja = hojaDian(hojas);
  if (!hoja) return { error: 'El archivo no es un reporte de documentos de la DIAN.', documentos: [] };
  const indices = indicesDe(hoja.filas[0]);
  const faltan = COLUMNAS_DIAN.filter((c) => c.req && indices[c.key] === undefined).map((c) => c.label);
  if (faltan.length) return { error: `Faltan columnas en el reporte de la DIAN: ${faltan.join(', ')}.`, documentos: [] };

  const porCufe = new Map(existentes.filter((d) => d.cufe).map((d) => [String(d.cufe).trim().toLowerCase(), d.numero]));
  const porClave = new Map(existentes.map((d) => [claveDocumento(d.idTercero, d.noDocumento), d.numero]));
  const cufesDelArchivo = new Map(); // cufe → fila donde apareció primero
  const clavesDelArchivo = new Map(); // tercero + N° documento → fila donde apareció primero
  const ignoradas = { emitidas: 0, eventos: 0, otros: 0 };
  const lotePuesto = loteCompleto(lote);
  const documentos = [];

  hoja.filas.slice(1).forEach((celdas, i) => {
    const nFila = i + 2;
    const celda = (k) => (indices[k] === undefined ? '' : celdas[indices[k]] ?? '');
    const texto = (k) => aTexto(celda(k));
    if (COLUMNAS_DIAN.every((c) => texto(c.key) === '')) return;

    const grupo = normalizar(texto('grupo'));
    const tipo = normalizar(texto('tipo'));
    if (grupo === 'emitido') { ignoradas.emitidas += 1; return; }
    if (tipo === TIPO_EVENTO) { ignoradas.eventos += 1; return; }
    if (grupo !== 'recibido' || (tipo !== TIPO_FACTURA && tipo !== TIPO_NOTA_CREDITO)) { ignoradas.otros += 1; return; }

    const idTercero = texto('nitEmisor');
    const folio = texto('folio');
    const noDocumento = `${texto('prefijo')}${folio}`;
    const tercero = idTercero ? buscarTercero(idTercero) : null;
    const razonSocial = tercero?.razonSocial ?? texto('nombreEmisor');
    const cufe = texto('cufe');
    const fechaDoc = parsearFecha(celda('fechaEmision')) ?? '';
    const totalCrudo = parsearNumero(celda('total'));
    const totalDian = totalCrudo === null ? null : redondear(totalCrudo); // centavos, como el resto del módulo
    const comun = {
      clave: `${hoja.nombre}:${nFila}`,
      idTercero,
      razonSocial,
      noDocumento,
      fecha: fechaDoc,
      fila: { hoja: hoja.nombre, n: nFila },
      cufe,
      pctsDelTercero: [],
      numeroExistente: null,
    };

    // Nota crédito: se muestra con su valor, nunca se importa (no dice a qué factura afecta).
    if (tipo === TIPO_NOTA_CREDITO) {
      documentos.push({
        ...comun, tipoDoc: 'Nota crédito', vence: '', form: null, nItems: 0, items: [],
        total: totalDian ?? 0, totalDian: totalDian ?? 0, estado: 'nota-credito', errores: [],
        terceroNuevo: false, origenValores: null, notas: [],
      });
      return;
    }

    const errores = [];
    const err = (msg) => errores.push(`${hoja.nombre}, fila ${nFila}: ${msg}`);
    if (!idTercero) err('falta NIT Emisor.');
    if (!folio) err('falta Folio.');
    if (!cufe) err('falta CUFE/CUDE.');
    const claveCufe = cufe.toLowerCase();
    if (cufe && cufesDelArchivo.has(claveCufe)) err(`el CUFE ya está en la fila ${cufesDelArchivo.get(claveCufe)}.`);
    else if (cufe) cufesDelArchivo.set(claveCufe, nFila);
    if (idTercero && folio) {
      const claveDoc = claveDocumento(idTercero, noDocumento);
      if (clavesDelArchivo.has(claveDoc)) err(`la factura ${noDocumento} de este tercero ya está en la fila ${clavesDelArchivo.get(claveDoc)}.`);
      else clavesDelArchivo.set(claveDoc, nFila);
    }
    if (!fechaDoc) err(`Fecha Emisión "${texto('fechaEmision')}" no es una fecha válida.`);
    if (totalDian === null || totalDian <= 0) err(`Total "${texto('total')}" debe ser un número mayor que cero.`);
    const monto = (k, label) => {
      if (!texto(k)) return 0;
      const n = parsearNumero(celda(k));
      if (n === null || n < 0) { err(`${label} "${texto(k)}" no es un valor válido.`); return 0; }
      return redondear(n);
    };
    const iva = monto('iva', 'IVA');
    const inc = monto('inc', 'INC'); // el INC va dentro del no gravado
    if (!ESTADOS_ACEPTADOS.includes(normalizar(texto('estado')))) err(`Estado "${texto('estado')}" no aceptado (Aprobado, Aprobado con notificación).`);
    if (texto('divisa') && normalizar(texto('divisa')) !== 'cop') err(`Divisa "${texto('divisa')}" no soportada: solo COP.`);
    const formaPago = texto('formaPago');
    if (formaPago !== '1' && formaPago !== '2') err(`Forma de Pago "${formaPago}" no válida (1 = contado, 2 = crédito).`);
    if (totalDian !== null && totalDian > 0 && partesDe(iva, inc, totalDian).residuo < -TOLERANCIA_BASE) {
      err(`el IVA no corresponde a una tarifa del ${TARIFA_GRAVADA} % o menor.`);
    }

    let vence = '';
    if (fechaDoc && formaPago === '1') vence = fechaDoc;
    if (fechaDoc && formaPago === '2') vence = sumarDias(fechaDoc, tercero?.plazoDias ?? PLAZO_DEFECTO);

    const pred = predeterminadosDe(idTercero);
    const origenValores = pred ? 'tercero' : 'lote';
    const valores = pred ?? lote;
    const terceroNuevo = Boolean(idTercero) && !tercero;
    const conErrores = errores.length > 0;

    let form = null;
    let items = [];
    let ivaCalculado = iva;
    if (!conErrores) {
      form = {
        ...aplicarTercero(formularioInicial(fechaDoc), idTercero),
        razonSocial,
        razonSocialRtn: razonSocial,
        idSede: valores.idSede,
        cCosto: valores.cCosto,
        concepto: valores.concepto,
        cuenta: valores.cuenta,
        tipoDoc: 'Factura',
        noDocumento,
        fecha: fechaDoc,
        fechaDoc,
        vence,
        venceManual: true,
      };
      if (pred || lotePuesto) items = itemsDe({ idTercero, noDocumento, iva, inc, totalDian, valores });
      if (items.length) ivaCalculado = calcularTotales(items).iva;
    }

    const numeroExistente = conErrores ? null
      : (porCufe.get(claveCufe) ?? porClave.get(claveDocumento(idTercero, noDocumento)) ?? null);
    let estado = 'nuevo';
    if (conErrores) estado = 'error';
    else if (numeroExistente) estado = 'duplicado';

    const notas = [];
    if (terceroNuevo) notas.push('Se crea el tercero con el NIT y el nombre de la DIAN, sin datos tributarios: sus retenciones salen en 0.');
    notas.push(`Sede, centro de costo, concepto, cuenta y gasto: ${pred ? 'predeterminados del tercero' : 'valores del lote'}.`);

    const incOmitido = items.length > 0 && partesDe(iva, inc, totalDian).incOmitido;
    const notaInc = incOmitido ? `El INC (${formatMoneda(inc)}) no quedó como ítem.` : '';
    if (ivaCalculado !== redondear(iva)) {
      notas.push(`IVA calculado ${formatMoneda(ivaCalculado)}; la DIAN reporta ${formatMoneda(iva)} (diferencia de redondeo).${notaInc ? ` ${notaInc}` : ''}`);
    } else if (notaInc) notas.push(notaInc);

    documentos.push({
      ...comun,
      tipoDoc: 'Factura',
      vence,
      form,
      nItems: items.length,
      items,
      total: items.length ? calcularTotales(items).total : (totalDian ?? 0),
      totalDian: totalDian ?? 0,
      estado,
      errores,
      numeroExistente,
      terceroNuevo,
      origenValores,
      notas,
    });
  });

  if (!documentos.length) return { error: 'El reporte no tiene facturas recibidas.', documentos: [] };

  const nuevos = documentos.filter((d) => d.estado === 'nuevo');
  const tercerosNuevos = [];
  for (const d of nuevos) {
    if (d.terceroNuevo && !tercerosNuevos.some((t) => t.id === d.idTercero)) {
      tercerosNuevos.push({ id: d.idTercero, razonSocial: d.razonSocial });
    }
  }
  return {
    error: null,
    documentos,
    hojaPrincipal: hoja.nombre,
    ignoradas: { ...ignoradas, total: ignoradas.emitidas + ignoradas.eventos + ignoradas.otros },
    necesitanLote: nuevos.filter((d) => d.origenValores === 'lote').length,
    tercerosNuevos,
  };
}

// Formulario "Nuevo documento por pagar" — lógica pura (sin React ni Date: la
// fecha de "hoy" la pasa quien llama), probada en __tests__/nuevoDocumento.test.mjs.
import { TERCEROS_CATALOGO } from './mockCatalogo.js';
import { sumarDias } from './formato.js';
import { ASEGURADORAS_CATALOGO } from '../CatalogoAseguradorasModal/mockAseguradorasData.js';
import { registrarTerceros, tercerosCreados } from './tercerosStore.js';

export const SEDE_FORM_OPTIONS = [{ value: '01', label: 'Principal' }];

export const CONCEPTO_OPTIONS = [
  'Diversos Administrativos', 'Servicios Públicos', 'Compra de insumos médicos', 'Honorarios',
  'Papelería y útiles', 'Reactivos de laboratorio', 'Servicio de aseo hospitalario',
].map((c) => ({ value: c, label: c }));

// Cada cuenta trae su tipo de cuenta y de entidad (solo lectura en el formulario).
export const CUENTAS = {
  '900049238PLUSCO': { tipoCuenta: 'CJG', tipoEntidad: 'CJA' },
};
export const CUENTA_OPTIONS = Object.keys(CUENTAS).map((c) => ({ value: c, label: c }));

export const TIPO_DOC_OPTIONS = ['Factura', 'Cuenta Cobro', 'Documento equivalente'].map((t) => ({ value: t, label: t }));

// Datos tributarios del tercero (los trae al digitar su id). Lo que no esté acá
// toma los valores por defecto de DATOS_TRIBUTARIOS_DEFECTO.
// `ivaPct` / `retefuentePct`: IVA y retefuente que el tercero tiene asociados; el detalle
// (ítem) arranca con esos tipos.
export const DATOS_TRIBUTARIOS_DEFECTO = {
  contribuyente: 'NR', autorretenedor: 'No', catReteica: '00', catReteiva: '00', actEcon: 'NA', actEconCod: '00',
  ivaPct: 0, retefuentePct: 0,
};
const TRIBUTARIOS_POR_TERCERO = {
  1067947228: { ivaPct: 19, retefuentePct: 2.5 },
  900123456: { contribuyente: 'GC' },
  800199436: { contribuyente: 'GC', autorretenedor: 'Sí' },
};

// Proveedores de ejemplo del catálogo + los terceros del selector global (aseguradoras/EPS,
// @/Components/CatalogoAseguradorasModal), para que cualquier id elegido en la lupa exista.
const BASE_TERCEROS = [
  ...TERCEROS_CATALOGO,
  ...ASEGURADORAS_CATALOGO
    .filter((a) => !TERCEROS_CATALOGO.some(([id]) => id === a.idTercero))
    .map((a) => [a.idTercero, a.razonSocial]),
];

// Registros del selector de terceros (lupa de Id. tercero): los proveedores de ejemplo (sin
// ciudad en el mock) primero y después las aseguradoras/EPS con su ciudad. Mismo shape que
// ASEGURADORAS_CATALOGO, que es lo que pinta CatalogoAseguradorasModal.
export const TERCEROS_SELECTOR = [
  ...TERCEROS_CATALOGO.map(([idTercero, razonSocial]) => ({ idTercero, razonSocial, idCiudad: '', ciudad: '' })),
  ...ASEGURADORAS_CATALOGO.filter((a) => !TERCEROS_CATALOGO.some(([id]) => id === a.idTercero)),
];

// Plazo de crédito (días) que da cada proveedor; de él sale el vencimiento sugerido. 0 = de
// contado (vence el mismo día del documento). El que no esté acá usa PLAZO_DEFECTO.
export const PLAZO_DEFECTO = 30;
const PLAZO_POR_TERCERO = {
  1067947228: 0,
  890204567: 15,
  800199436: 15,
  900765432: 20,
  860005114: 45,
};

export const TERCEROS = BASE_TERCEROS.map(([id, razonSocial]) => ({
  id, razonSocial, ...DATOS_TRIBUTARIOS_DEFECTO, ...TRIBUTARIOS_POR_TERCERO[id],
  plazoDias: PLAZO_POR_TERCERO[id] ?? PLAZO_DEFECTO,
}));

// Un tercero creado en la sesión (importación DIAN) no tiene datos tributarios: toma los por
// defecto (retenciones en 0) y el plazo por defecto.
const deSesion = (t) => ({ ...t, ...DATOS_TRIBUTARIOS_DEFECTO, plazoDias: PLAZO_DEFECTO });

/** @param {string} id */
export function buscarTercero(id) {
  const k = String(id ?? '').trim();
  const t = TERCEROS.find((x) => x.id === k);
  if (t) return t;
  const creado = tercerosCreados().find((x) => x.id === k);
  return creado ? deSesion(creado) : null;
}

/** Registros del selector de terceros: los del catálogo y, al final, los creados en la sesión. */
export function tercerosSelector() {
  const extra = tercerosCreados()
    .filter((t) => !TERCEROS_SELECTOR.some((s) => s.idTercero === t.id))
    .map((t) => ({ idTercero: t.id, razonSocial: t.razonSocial, idCiudad: '', ciudad: '' }));
  return extra.length ? [...TERCEROS_SELECTOR, ...extra] : TERCEROS_SELECTOR;
}

/**
 * Crea los terceros que todavía no existen (ni en el catálogo ni en la sesión). Devuelve
 * cuántos creó. Lo llama la importación del reporte DIAN al confirmar.
 * @param {Array<{ id: string, razonSocial: string }>} lista
 */
export function registrarTercerosNuevos(lista) {
  return registrarTerceros(lista.filter((t) => !TERCEROS.some((x) => x.id === String(t.id ?? '').trim())));
}

export function formularioInicial(hoy) {
  return {
    idSede: '01',
    cia: '01',
    cCosto: '',
    fecha: hoy,
    inicioDepreciacion: '',
    concepto: '',
    referencia: '',
    cuenta: '',
    idTercero: '',
    razonSocial: '',
    contribuyente: '',
    autorretenedor: '',
    catReteica: '',
    catReteiva: '',
    actEcon: '',
    actEconCod: '',
    // Anticipos del tercero aplicados a este documento: [{ numero (CE), valor }] (ver anticipos.js).
    anticipos: [],
    retecree: '0',
    tipoDoc: '',
    noDocumento: '',
    fechaDoc: hoy,
    vence: '',
    // true cuando el usuario eligió el vencimiento: deja de seguir al sugerido (ver cambiarVence).
    venceManual: false,
    pagoElectronico: false,
    idTerceroRtn: '',
    razonSocialRtn: '',
    observaciones: '',
  };
}

/** Tipo de cuenta y de entidad que corresponden a la cuenta elegida ('' si no hay). */
export const datosCuenta = (cuenta) => CUENTAS[cuenta] ?? { tipoCuenta: '', tipoEntidad: '' };

/**
 * Aplica el id de tercero digitado: trae sus datos si existe. El tercero de
 * retención (Rtn.) es siempre el mismo emisor: no se elige aparte.
 * @param {ReturnType<typeof formularioInicial>} f
 * @param {string} idTercero
 */
export function aplicarTercero(f, idTercero) {
  const t = buscarTercero(idTercero);
  return conVenceSugerido({
    ...f,
    idTercero,
    razonSocial: t?.razonSocial ?? '',
    contribuyente: t?.contribuyente ?? '',
    autorretenedor: t?.autorretenedor ?? '',
    catReteica: t?.catReteica ?? '',
    catReteiva: t?.catReteiva ?? '',
    actEcon: t?.actEcon ?? '',
    actEconCod: t?.actEconCod ?? '',
    // Los anticipos aplicados son del tercero anterior: otro tercero arranca sin ninguno.
    anticipos: idTercero.trim() === f.idTercero.trim() ? f.anticipos : [],
    idTerceroRtn: idTercero,
    razonSocialRtn: t?.razonSocial ?? '',
  });
}

/**
 * Vencimiento sugerido: fecha del documento + plazo de crédito del tercero. '' sin tercero
 * conocido o sin fecha del documento.
 * @param {{ idTercero: string, fechaDoc: string }} f
 */
export function venceSugerido(f) {
  const t = buscarTercero(f.idTercero ?? '');
  if (!t || !f.fechaDoc) return '';
  return sumarDias(f.fechaDoc, t.plazoDias);
}

/** Plazo de crédito del tercero del formulario (null si no hay tercero conocido). */
export function plazoDelTercero(f) {
  return buscarTercero(f.idTercero ?? '')?.plazoDias ?? null;
}

/** Mientras el usuario no haya elegido el vencimiento, lo mantiene en el sugerido. */
function conVenceSugerido(f) {
  return f.venceManual ? f : { ...f, vence: venceSugerido(f) };
}

/** Cambia la fecha del documento; el vencimiento la sigue si es el sugerido. */
export function cambiarFechaDoc(f, fechaDoc) {
  return conVenceSugerido({ ...f, fechaDoc });
}

/** El usuario elige el vencimiento: si coincide con el sugerido, vuelve a seguirlo. */
export function cambiarVence(f, vence) {
  const sugerido = venceSugerido(f);
  return { ...f, vence, venceManual: !sugerido || vence !== sugerido };
}

/** "Usar la sugerida": vuelve al vencimiento sugerido y a seguirlo. */
export function usarVenceSugerido(f) {
  return conVenceSugerido({ ...f, venceManual: false });
}

const REQUERIDOS = {
  idSede: 'Elige la sede.',
  cCosto: 'Indica el centro de costo.',
  fecha: 'Indica la fecha.',
  concepto: 'Elige el concepto.',
  cuenta: 'Elige la cuenta.',
  idTercero: 'Indica el tercero.',
  tipoDoc: 'Elige el tipo de documento.',
  noDocumento: 'Indica el número del documento.',
  fechaDoc: 'Indica la fecha del documento.',
  vence: 'Indica la fecha de vencimiento.',
};

/**
 * @param {ReturnType<typeof formularioInicial>} f
 * @returns {Record<string,string>} errores por campo (vacío = válido)
 */
export function validarFormulario(f) {
  const errores = {};
  for (const [k, msg] of Object.entries(REQUERIDOS)) {
    if (!String(f[k]).trim()) errores[k] = msg;
  }
  if (f.idTercero.trim() && !buscarTercero(f.idTercero)) errores.idTercero = 'No existe un tercero con ese id.';
  if (f.fechaDoc && f.vence && f.vence < f.fechaDoc) {
    errores.vence = 'No puede ser anterior a la fecha del documento.';
  }
  if (f.inicioDepreciacion && f.fecha && f.inicioDepreciacion < f.fecha) {
    errores.inicioDepreciacion = 'No puede ser anterior a la fecha del documento.';
  }
  const rete = Number(String(f.retecree).replace(',', '.'));
  if (!Number.isFinite(rete) || rete < 0 || rete > 100) errores.retecree = 'Debe estar entre 0 y 100.';
  return errores;
}

/**
 * Clave que identifica un documento del proveedor: tercero + N° de documento (sin espacios
 * alrededor, el número sin distinguir mayúsculas). La misma regla usa Importar.
 */
export const claveDocumento = (idTercero, noDocumento) => (
  `${String(idTercero ?? '').trim()}|${String(noDocumento ?? '').trim().toUpperCase()}`
);

/**
 * Número del documento del catálogo que ya tiene el mismo tercero y N° de documento que el
 * formulario, o null. `numeroPropio`: el documento que se edita (no choca consigo mismo).
 */
export function documentoDuplicado(f, documentos, numeroPropio = null) {
  if (!String(f.idTercero).trim() || !String(f.noDocumento).trim()) return null;
  const clave = claveDocumento(f.idTercero, f.noDocumento);
  const otro = documentos.find((d) => d.numero !== numeroPropio && claveDocumento(d.idTercero, d.noDocumento) === clave);
  return otro ? otro.numero : null;
}

/** Siguiente número consecutivo (10 dígitos) a partir de los documentos existentes. */
export function siguienteNumero(docs) {
  const max = docs.reduce((m, d) => Math.max(m, Number(d.numero) || 0), 0);
  return String(max + 1).padStart(10, '0');
}

/**
 * Documento en borrador a partir del formulario ya validado. Nace sin ítems:
 * los totales salen en cero hasta que se agreguen.
 */
export function construirDocumento(f, numero) {
  return {
    numero,
    fecha: f.fecha,
    cia: f.cia,
    sede: f.idSede,
    cCosto: f.cCosto.trim(),
    idTercero: f.idTercero.trim(),
    razonSocial: f.razonSocial,
    anticipos: f.anticipos.map((a) => ({ ...a })),
    tipoDoc: f.tipoDoc,
    noDocumento: f.noDocumento.trim(),
    fechaDoc: f.fechaDoc,
    retecree: f.retecree,
    vence: f.vence,
    concepto: f.concepto,
    estado: 'borrador',
    pagoElectronico: f.pagoElectronico,
    conDocEquivalente: false,
    items: [],
    comprobantes: [],
    cajaMenor: [],
    referencia: f.referencia.trim(),
    cuenta: f.cuenta,
    inicioDepreciacion: f.inicioDepreciacion,
    // Rtn. = emisor siempre (también al editar uno que lo tenía distinto).
    idTerceroRtn: f.idTercero.trim(),
    razonSocialRtn: f.razonSocial,
    observaciones: f.observaciones.trim(),
  };
}

/**
 * Formulario precargado con un documento existente (modo edición). Los datos
 * tributarios se re-derivan del tercero; lo que el documento no guarda toma el
 * valor inicial.
 */
export function formularioDesdeDocumento(d, hoy) {
  const base = formularioInicial(hoy);
  const f = aplicarTercero({
    ...base,
    idSede: d.sede ?? base.idSede,
    cia: d.cia ?? base.cia,
    cCosto: d.cCosto ?? '',
    fecha: d.fecha ?? base.fecha,
    inicioDepreciacion: d.inicioDepreciacion ?? '',
    concepto: d.concepto ?? '',
    referencia: d.referencia ?? '',
    cuenta: d.cuenta ?? '',
    retecree: d.retecree ?? base.retecree,
    tipoDoc: d.tipoDoc ?? '',
    noDocumento: d.noDocumento ?? '',
    fechaDoc: d.fechaDoc ?? d.fecha ?? base.fechaDoc,
    vence: d.vence ?? '',
    // Al editar se respeta el vencimiento guardado (no se recalcula al abrir).
    venceManual: true,
    pagoElectronico: Boolean(d.pagoElectronico),
    observaciones: d.observaciones ?? '',
  }, d.idTercero ?? '');
  // Después de aplicarTercero: al pasar del tercero vacío al del documento los limpiaría.
  f.anticipos = (d.anticipos ?? []).map((a) => ({ ...a }));
  return f;
}

/** Documento existente con los datos del formulario; conserva número, estado y listas. */
export function actualizarDocumento(d, f) {
  return {
    ...d,
    ...construirDocumento(f, d.numero),
    estado: d.estado,
    conDocEquivalente: d.conDocEquivalente,
    items: d.items,
    comprobantes: d.comprobantes,
    cajaMenor: d.cajaMenor,
  };
}

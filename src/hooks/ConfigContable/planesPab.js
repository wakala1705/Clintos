// Definición de las 4 tablas de la pantalla "Planes de Atención Básica (PAB)"
// (Generales → Planes → PAB), con el mismo formato que `detalle` de catalogos.js:
// la lista de PAB es el primer nivel y de cada PAB cuelgan sus tarifas y sus
// servicios; de cada servicio, sus condiciones.
import { TARIFAS_CATALOGO } from './mockConfigContable';

const siNo = (v) => (Number(v) === 1 ? 'Sí' : 'No');
const opciones = (lista) => lista.map((v) => ({ value: v, label: v }));

// Campo "Id. tarifa" con su lupa ("Seleccionar tarifa"): al elegir una tarifa trae también su descripción.
const SELECTOR_TARIFA = {
  titulo: 'Seleccionar tarifa',
  filas: TARIFAS_CATALOGO,
  clave: 'idTarifa',
  columnas: [{ key: 'idTarifa', label: 'Id. tarifa' }, { key: 'descripcion', label: 'Descripción' }],
};
export const descripcionTarifa = (idTarifa) => TARIFAS_CATALOGO.find((t) => t.idTarifa === idTarifa)?.descripcion ?? '';

export const PAB = {
  campo: 'pab',
  titulo: 'Planes PAB',
  singular: 'PAB',
  clave: 'idPab',
  columnas: [
    { key: 'idPab', label: 'Id. PAB' },
    { key: 'descripcion', label: 'Descripción' },
    { key: 'estado', label: 'Estado' },
  ],
  campos: [
    { key: 'idPab', label: 'Id. PAB', tipo: 'texto', requerido: true, clave: true, maxLength: 5 },
    { key: 'descripcion', label: 'Nombre', tipo: 'texto', requerido: true, maxLength: 80 },
    { key: 'estado', label: 'Estado', tipo: 'select', options: opciones(['Activo', 'Inactivo']), requerido: true },
    // Un PAB nace con una tarifa; las demás se agregan en la tabla de tarifas.
    {
      key: 'idTarifa', label: 'Id. tarifa', tipo: 'selector', selector: SELECTOR_TARIFA, requerido: true, soloAlCrear: true, maxLength: 5,
      validar: (v) => (descripcionTarifa(v) ? null : 'No existe esa tarifa'),
    },
  ],
  nuevo: { idPab: '', descripcion: '', estado: '', idTarifa: '', tarifas: [], servicios: [] },
  nombreDe: (f) => `${f.idPab} · ${f.descripcion}`,
};

export const TARIFAS_PAB = {
  campo: 'tarifas',
  titulo: 'Tarifas',
  singular: 'tarifa',
  clave: 'idTarifa',
  columnas: [
    { key: 'idTarifa', label: 'Id. tarifa' },
    { key: 'descripcion', label: 'Descripción' },
  ],
  campos: [
    {
      key: 'idTarifa', label: 'Id. tarifa', tipo: 'selector', clave: true, requerido: true, maxLength: 5,
      selector: { ...SELECTOR_TARIFA, completar: (t) => ({ descripcion: t.descripcion }) },
      validar: (v) => (descripcionTarifa(v) ? null : 'No existe esa tarifa'),
    },
    { key: 'descripcion', label: 'Descripción', tipo: 'texto', soloLectura: true },
  ],
  nuevo: { idTarifa: '', descripcion: '' },
  nombreDe: (f) => `${f.idTarifa} · ${f.descripcion}`,
};

export const SERVICIOS_PAB = {
  campo: 'servicios',
  titulo: 'Servicios',
  singular: 'servicio',
  clave: 'idServicio',
  columnas: [
    { key: 'idServicio', label: 'Id. servicio' },
    { key: 'descripcion', label: 'Descripción' },
    { key: 'adora', label: 'Adora?', grupo: 'Condiciones', render: (f) => siNo(f.adora) },
    { key: 'enteGu', label: 'Ente gub.?', grupo: 'Condiciones', render: (f) => siNo(f.enteGu) },
    { key: 'estado', label: 'Estado?', grupo: 'Condiciones', render: (f) => siNo(f.estado) },
    { key: 'edad', label: 'Edad?', grupo: 'Condiciones', render: (f) => siNo(f.edad) },
  ],
  campos: [
    { key: 'idServicio', label: 'Id. servicio', tipo: 'texto', requerido: true, clave: true, maxLength: 15 },
    { key: 'descripcion', label: 'Descripción', tipo: 'texto', requerido: true },
    { key: 'adora', label: 'Adora', tipo: 'check' },
    { key: 'enteGu', label: 'Ente gubernamental', tipo: 'check' },
    { key: 'estado', label: 'Por estado', tipo: 'check' },
    { key: 'edad', label: 'Por edad', tipo: 'check' },
  ],
  nuevo: {
    idServicio: '', descripcion: '', adora: 0, enteGu: 0, estado: 0, edad: 0, condiciones: [],
  },
  nombreDe: (f) => `${f.idServicio} · ${f.descripcion}`,
};

export const CONDICIONES_PAB = {
  campo: 'condiciones',
  titulo: 'Condiciones',
  singular: 'condición',
  clave: 'item',
  columnas: [
    { key: 'tipo', label: 'Tipo' },
    { key: 'grupoEnf', label: 'Grupo enf.' },
    { key: 'edadInicial', label: 'Inicial', grupo: 'Edad', align: 'right' },
    { key: 'edadFinal', label: 'Final', grupo: 'Edad', align: 'right' },
  ],
  campos: [
    { key: 'tipo', label: 'Tipo', tipo: 'select', options: opciones(['Estado', 'Edad']), requerido: true },
    { key: 'grupoEnf', label: 'Grupo enf.', tipo: 'texto', maxLength: 5 },
    { key: 'edadInicial', label: 'Edad inicial', tipo: 'numero', requerido: true, entero: true, noNegativo: true },
    { key: 'edadFinal', label: 'Edad final', tipo: 'numero', requerido: true, entero: true, noNegativo: true },
  ],
  nuevo: { tipo: 'Estado', grupoEnf: '', edadInicial: 0, edadFinal: 0 },
  validar: (v) => (Number(v.edadFinal) < Number(v.edadInicial) ? 'La edad final no puede ser menor que la inicial.' : null),
  nombreDe: (f) => `${f.tipo} ${f.grupoEnf}`.trim(),
};

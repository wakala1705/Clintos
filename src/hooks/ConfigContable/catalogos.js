// Definición declarativa de cada catálogo de Configuración → Contable: título,
// columnas de la tabla y campos del formulario. La UI (ConfigCatalogo) no sabe
// nada de contabilidad: todo lo propio de cada catálogo vive acá.
//
// columna: { key, label, grupo?, align?, render?(fila) }
//   `grupo` arma el encabezado de 2 niveles (Períodos).
// campo:   { key, label, tipo: 'texto'|'select'|'fecha'|'check', options?,
//            requerido?, clave?, maxLength? }   `clave`: no se edita al editar.
import { CIUDADES, GRUPOS_AREA, REGIMENES } from './mockConfigContable';

const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];
const ESTADOS_PERIODO = ['Abierto', 'Cerrado'];
const opciones = (lista) => lista.map((v) => ({ value: v, label: v }));
const opcionesMes = () => MESES.map((m, i) => ({ value: String(i + 1), label: m }));
// 'YYYY-MM-DD' → 'DD/MM/AAAA' sin pasar por Date (evita desfases de zona).
const fechaCorta = (iso) => (iso ? iso.split('-').reverse().join('/') : '');
const siNo =(v) => (Number(v) === 1 ? 'Sí' : 'No');
const ciudadLabel = (codigo) => {
  const c = CIUDADES.find((x) => x.codigo === codigo);
  return c ? `${c.codigo} · ${c.nombre}` : codigo;
};
const grupoLabel = (codigo) => {
  const g = GRUPOS_AREA.find((x) => x.codigo === codigo);
  return g ? `${g.codigo} · ${g.nombre}` : codigo;
};

export const CATALOGOS = {
  'tipos-tercero': {
    id: 'tipos-tercero',
    titulo: 'Tipos de terceros',
    singular: 'tipo de tercero',
    ordenInicial: 'tipo',
    columnas: [
      { key: 'tipo', label: 'Tipo' },
      { key: 'descripcion', label: 'Descripción' },
      { key: 'regimen', label: 'Régimen' },
    ],
    campos: [
      { key: 'tipo', label: 'Tipo', tipo: 'texto', requerido: true, clave: true, maxLength: 10 },
      { key: 'descripcion', label: 'Descripción', tipo: 'texto', requerido: true },
      { key: 'regimen', label: 'Régimen', tipo: 'select', options: opciones(REGIMENES), requerido: true },
    ],
    nuevo: { tipo: '', descripcion: '', regimen: '' },
    nombreDe: (f) => f.descripcion,
  },

  periodos: {
    id: 'periodos',
    titulo: 'Períodos contables',
    singular: 'período',
    ordenInicial: 'anio',
    filtros: [
      {
        key: 'anio',
        placeholder: 'Todos los años',
        options: (filas) => [...new Set(filas.map((f) => String(f.anio)))].sort().map((a) => ({ value: a, label: a })),
      },
      { key: 'mes', placeholder: 'Todos los meses', options: opcionesMes },
    ],
    columnas: [
      { key: 'anio', label: 'Año', align: 'right' },
      { key: 'mes', label: 'Mes', align: 'right' },
      { key: 'nombre', label: 'Nombre período' },
      { key: 'inicio', label: 'Inicio', grupo: 'Vigencia', render: (f) => fechaCorta(f.inicio) },
      { key: 'fin', label: 'Fin', grupo: 'Vigencia', render: (f) => fechaCorta(f.fin) },
      { key: 'inventario', label: 'Inventario', grupo: 'Estado del período' },
      { key: 'contabilidad', label: 'Contabilidad', grupo: 'Estado del período' },
      { key: 'paag', label: 'PAAG', grupo: 'Ajuste x inflación' },
      { key: 'tipoAjuste', label: 'Tipo ajuste', grupo: 'Ajuste x inflación' },
      { key: 'estadoAjuste', label: 'Estado', grupo: 'Ajuste x inflación' },
    ],
    campos: [
      { key: 'anio', label: 'Año', tipo: 'texto', requerido: true, clave: true, maxLength: 4 },
      { key: 'mes', label: 'Mes', tipo: 'select', options: opcionesMes(), requerido: true, clave: true },
      { key: 'nombre', label: 'Nombre período', tipo: 'texto', requerido: true },
      { key: 'inicio', label: 'Inicio de vigencia', tipo: 'fecha', requerido: true },
      { key: 'fin', label: 'Fin de vigencia', tipo: 'fecha', requerido: true },
      { key: 'inventario', label: 'Estado de inventario', tipo: 'select', options: opciones(ESTADOS_PERIODO), requerido: true },
      { key: 'contabilidad', label: 'Estado de contabilidad', tipo: 'select', options: opciones(ESTADOS_PERIODO), requerido: true },
      { key: 'paag', label: 'PAAG', tipo: 'texto' },
      { key: 'tipoAjuste', label: 'Tipo ajuste', tipo: 'texto' },
      { key: 'estadoAjuste', label: 'Estado del ajuste', tipo: 'texto' },
    ],
    nuevo: {
      anio: '', mes: '', nombre: '', inicio: '', fin: '', inventario: 'Abierto', contabilidad: 'Abierto',
      paag: '', tipoAjuste: '', estadoAjuste: '',
    },
    nombreDe: (f) => f.nombre || `${f.mes}/${f.anio}`,
    // Cerrar un período es una acción sensible: pide confirmación.
    confirmarGuardado: (previo, nuevo) => {
      const cierra = ['inventario', 'contabilidad'].filter(
        (k) => nuevo[k] === 'Cerrado' && previo?.[k] !== 'Cerrado',
      );
      if (cierra.length === 0) return null;
      return `Vas a cerrar ${cierra.join(' y ')} de este período. Mientras esté cerrado no se podrán registrar movimientos en él.`;
    },
  },

  'centros-costo': {
    id: 'centros-costo',
    titulo: 'Centros de costo',
    singular: 'centro de costo',
    ordenInicial: 'codigo',
    columnas: [
      { key: 'codigo', label: 'CCosto' },
      { key: 'nombre', label: 'Nombre centro' },
      { key: 'tipo', label: 'Tipo' },
      { key: 'ciudad', label: 'Ciudad', render: (f) => ciudadLabel(f.ciudad) },
    ],
    campos: [
      { key: 'codigo', label: 'Código', tipo: 'texto', requerido: true, clave: true, maxLength: 10 },
      { key: 'nombre', label: 'Nombre centro', tipo: 'texto', requerido: true },
      { key: 'tipo', label: 'Tipo', tipo: 'select', options: opciones(['Detalle', 'Título']), requerido: true },
      {
        key: 'ciudad',
        label: 'Ciudad',
        tipo: 'select',
        options: CIUDADES.map((c) => ({ value: c.codigo, label: `${c.codigo} · ${c.nombre}` })),
        requerido: true,
      },
    ],
    nuevo: { codigo: '', nombre: '', tipo: 'Detalle', ciudad: '23001' },
    nombreDe: (f) => f.nombre,
  },

  'areas-funcionales': {
    id: 'areas-funcionales',
    titulo: 'Áreas funcionales',
    singular: 'área funcional',
    ordenInicial: 'id',
    columnas: [
      { key: 'id', label: 'Id.' },
      { key: 'nombre', label: 'Área funcional' },
      { key: 'grupo', label: 'Grupo de área', render: (f) => grupoLabel(f.grupo) },
      { key: 'contable', label: 'Contable', render: (f) => siNo(f.contable) },
      { key: 'prestacion', label: 'Prestación', render: (f) => siNo(f.prestacion) },
      { key: 'bodegaDia', label: 'Bodega día', render: (f) => siNo(f.bodegaDia) },
    ],
    campos: [
      { key: 'id', label: 'Id.', tipo: 'texto', requerido: true, clave: true, maxLength: 10 },
      { key: 'nombre', label: 'Área funcional', tipo: 'texto', requerido: true },
      {
        key: 'grupo',
        label: 'Grupo de área',
        tipo: 'select',
        options: GRUPOS_AREA.map((g) => ({ value: g.codigo, label: `${g.codigo} · ${g.nombre}` })),
        requerido: true,
      },
      { key: 'contable', label: 'Contable', tipo: 'check' },
      { key: 'prestacion', label: 'Prestación', tipo: 'check' },
      { key: 'bodegaDia', label: 'Bodega día', tipo: 'check' },
    ],
    nuevo: { id: '', nombre: '', grupo: '', contable: 1, prestacion: 0, bodegaDia: 0 },
    nombreDe: (f) => f.nombre,
  },
};

// Pestañas de Inventario, en el orden del menú original (agrupadas ahí por
// separadores). Por ahora solo las pestañas: ninguna tiene pantalla todavía.
// separadorAntes: línea divisoria sobre la pestaña (los grupos del menú original).
const pestana = (id, label, separadorAntes = false) => ({
  id, label, catalogo: null, separadorAntes,
});
// Pestañas de Generales (menú Generales del sistema anterior). Planes,
// Servicios, Sedes, Terceros y Otros tenían submenú: por ahora son una pestaña.
export const GENERALES_TABS = [
  pestana('planes', 'Planes'),
  pestana('servicios', 'Servicios'),
  pestana('tarifas', 'Tarifas'),
  pestana('sedes', 'Sedes'),
  pestana('terceros', 'Terceros'),
  pestana('especialidades-medicas', 'Especialidades médicas'),
  pestana('medicos', 'Médicos'),
  pestana('variables-control', 'Variables de control'),
  pestana('tipos-reclamo', 'Tipos de reclamo'),
  pestana('causales', 'Causales'),
  pestana('tipos-alerta', 'Tipos de alerta'),
  pestana('departamentos-paises', 'Departamentos/Países'),
  pestana('ciudades', 'Ciudades'),
  pestana('programas-especiales', 'Programas especiales'),
  pestana('otros', 'Otros', true),
];

// Pestañas de Asistencial. Pagos compartidos, Consentimientos informados,
// Cirugías, Diagnósticos e Historias clínicas tenían submenú: por ahora son
// una pestaña.
export const ASISTENCIAL_TABS = [
  pestana('pagos-compartidos', 'Pagos compartidos'),
  pestana('equipos', 'Equipos'),
  pestana('tipos-habitacion', 'Tipos de habitación'),
  pestana('habitaciones', 'Habitaciones'),
  pestana('tipos-admision', 'Tipos admisión'),
  pestana('consentimientos-informados', 'Consentimientos informados'),
  pestana('cirugias', 'Cirugías'),
  pestana('diagnosticos', 'Diagnósticos'),
  pestana('historias-clinicas', 'Historias clínicas'),
];

// Pestañas de C. Externa. Modelo de agenda y Oncología tenían submenú: por
// ahora son una pestaña.
export const C_EXTERNA_TABS = [
  pestana('modelo-agenda', 'Modelo de agenda'),
  pestana('oncologia', 'Oncología'),
  pestana('clases-autorizaciones', 'Clases de autorizaciones'),
  pestana('preparacion-servicios', 'Preparación de servicios'),
  pestana('clases-novedad', 'Clases de novedad'),
  pestana('clasificadores', 'Clasificadores'),
  pestana('politicas-inventario-pyp', 'Políticas inventario PyP'),
];

// Pestañas de Financiero. Caja y Facturación tenían submenú: por ahora son
// una pestaña.
export const FINANCIERO_TABS = [
  pestana('caja', 'Caja'),
  pestana('bancos', 'Bancos'),
  pestana('formas-pago', 'Formas de pago'),
  pestana('operaciones-financieras', 'Operaciones financieras'),
  pestana('conceptos-notas', 'Conceptos de notas'),
  pestana('tipos-notas', 'Tipos de notas débito/crédito'),
  pestana('funcionarios', 'Funcionarios'),
  pestana('facturacion', 'Facturación', true),
  pestana('parametros-financieros', 'Parámetros financieros', true),
];

// Pestañas de Sistemas. Seguridad y Estaciones tenían submenú: por ahora son
// una pestaña.
export const SISTEMAS_TABS = [
  pestana('contadores-generales', 'Contadores generales del sistema'),
  pestana('variables-sistema', 'Variables del sistema'),
  pestana('variables-tablas', 'Variables de tablas'),
  pestana('tabla-generica', 'Tabla genérica'),
  pestana('noticias', 'Noticias'),
  pestana('mensajes', 'Mensajes'),
  pestana('seguridad', 'Seguridad'),
  pestana('estaciones', 'Estaciones'),
  pestana('validar-estructuras', 'Validar estructuras'),
  pestana('reportes-ag', 'Reportes AG'),
  pestana('correcciones-estados', 'Correcciones y estados', true),
  pestana('defaults', 'Defaults', true),
  pestana('datos-propietario', 'Datos propietario'),
  pestana('objetos-sistema', 'Objetos del sistema'),
  pestana('registro-licencia', 'Registro licencia', true),
];

// Pestañas de Archivo. "Salir" del menú original no es una configuración (es
// una acción): no se incluye, la sesión se cierra desde el menú de usuario.
export const ARCHIVO_TABS = [
  pestana('configurar-impresora', 'Configurar impresora'),
];

// Pestañas de Reportes.
export const REPORTES_TABS = [
  pestana('generacion', 'Generación'),
  pestana('configuracion-reportes', 'Configuración', true),
];

export const INVENTARIO_TABS = [
  pestana('tipos-bodega', 'Tipos de bodega'),
  pestana('bodegas', 'Bodegas'),
  pestana('tipos-movimiento', 'Tipos de movimiento'),
  pestana('tipos-articulo', 'Tipos de artículo'),
  pestana('clases', 'Clases', true),
  pestana('subclases', 'Subclases'),
  pestana('grupos', 'Grupos'),
  pestana('formas-farmaceuticas', 'Formas farmacéuticas'),
  pestana('concentracion', 'Concentración'),
  pestana('principios-activos', 'Principios activos'),
  pestana('unidades-medida', 'Unidades de medida'),
  pestana('genericos', 'Genéricos', true),
  pestana('articulos', 'Artículos'),
  pestana('articulos-bodega', 'Artículos por bodega', true),
  pestana('conceptos-otros-gastos', 'Conceptos de otros gastos/costos', true),
];

// Pestañas de Contable, en el orden del menú original. `catalogo: null` =
// todavía sin pantalla (Generales).
export const CONTABLE_TABS = [
  { id: 'tipos-tercero', label: 'Tipos de terceros', catalogo: 'tipos-tercero' },
  { id: 'periodos', label: 'Períodos contables', catalogo: 'periodos' },
  { id: 'generales', label: 'Generales', catalogo: null },
  { id: 'centros-costo', label: 'Centros de costo', catalogo: 'centros-costo' },
  { id: 'areas-funcionales', label: 'Áreas funcionales', catalogo: 'areas-funcionales' },
];

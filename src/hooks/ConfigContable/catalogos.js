// Definición declarativa de cada catálogo de Configuración → Contable: título,
// columnas de la tabla y campos del formulario. La UI (ConfigCatalogo) no sabe
// nada de contabilidad: todo lo propio de cada catálogo vive acá.
//
// columna: { key, label, grupo?, align?, render?(fila) }
//   `grupo` arma el encabezado de 2 niveles (Períodos).
// campo:   { key, label, tipo: 'texto'|'select'|'fecha'|'check', options?,
//            requerido?, clave?, maxLength? }   `clave`: no se edita al editar.
import {
  AREAS_FUNCIONALES_SEED, CENTROS_COSTO_SEED, CIUDADES, GRUPOS_AREA, REGIMENES, TABLAS_VARIABLES,
} from './mockConfigContable';
import { SEDES_CATALOGO } from '@/hooks/Sede/sede';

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
// Opciones de un select a partir de una lista de registros ("codigo · nombre") y
// su etiqueta para una celda ('' si el valor está vacío).
const SIN_ASIGNAR = { value: '', label: 'Sin asignar' };
const opcionesDe = (lista, clave, nombre) => lista.map((r) => ({ value: r[clave], label: `${r[clave]} · ${r[nombre]}` }));
const etiquetaDe = (lista, clave, nombre, valor) => {
  if (!valor) return '';
  const r = lista.find((x) => x[clave] === valor);
  return r ? `${r[clave]} · ${r[nombre]}` : valor;
};
// Número con separadores es-CO y `decimales` fijos ('' si no hay valor).
const formatoNumero = (n, decimales) => (n === '' || n === undefined || n === null
  ? ''
  : Number(n).toLocaleString('es-CO', { minimumFractionDigits: decimales, maximumFractionDigits: decimales }));
// Usuarios y sus sedes: solo se conoce "Activo"; "Inactivo" es la contraparte natural.
const ESTADOS_USUARIO = ['Activo', 'Inactivo'];
// Solicitudes de acceso: `Disable` = denegada; `Enable` y `Hide` = concedida.
const VISUALIZACIONES = ['Enable', 'Disable', 'Hide'];
const estadoSolicitud = (f) => (f.visualizacion === 'Disable' ? 'denegado' : 'concedido');
// Opciones de un filtro: los valores distintos de `campo` (sin vacíos), ordenados.
const valoresUnicos = (filas, campo) => [...new Set(filas.map((f) => f[campo]).filter(Boolean))].sort().map((v) => ({ value: v, label: v }));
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

  // Planes de atención (Generales → Planes). El formulario reproduce las 2
  // pestañas de la ventana original (Id. plan / Descripción). Del menú "⋯" de
  // cada plan salen "Cobertura por contrato" (`subpantallas`) y "Copiar contrato"
  // (`formularios`: pide datos y crea un plan nuevo a partir de éste).
  planes: {
    id: 'planes',
    titulo: 'Planes de atención',
    singular: 'plan',
    ordenInicial: 'idPlan',
    columnas: [
      { key: 'idPlan', label: 'Id. plan' },
      { key: 'nombre', label: 'Nombre plan' },
      { key: 'estado', label: 'Estado' },
      { key: 'tipoSistema', label: 'Tipo de sistema' },
      { key: 'idModeloPc', label: 'Id. modelo PC' },
    ],
    campos: [
      { key: 'idPlan', label: 'Id. plan', tipo: 'texto', requerido: true, clave: true, maxLength: 10 },
      { key: 'nombre', label: 'Nombre plan', tipo: 'texto', requerido: true, maxLength: 80 },
      { key: 'estado', label: 'Estado', tipo: 'select', options: opciones(['Activo', 'Inactivo']), requerido: true },
      { key: 'tipoSistema', label: 'Tipo de sistema', tipo: 'select', options: opciones(['Contributivo', 'Subsidiado', 'Particular', 'SOAT']), requerido: true },
      { key: 'idModeloPc', label: 'Id. modelo PC', tipo: 'texto', maxLength: 10 },
      { key: 'descripcion', label: 'Descripción', tipo: 'textarea', filas: 4 },
    ],
    nuevo: {
      idPlan: '', nombre: '', estado: 'Activo', tipoSistema: '', idModeloPc: '', descripcion: '', coberturas: [],
    },
    nombreDe: (f) => `${f.idPlan} · ${f.nombre}`,
    // `herramientas`: botones de la barra superior que abren una pantalla propia
    // (no atada a una fila); ConfigCatalogo las resuelve por `id`.
    herramientas: [
      { id: 'servicio-multiples-planes', label: 'Servicio en varios planes' },
    ],
    subpantallas: [
      {
        id: 'cobertura',
        label: 'Cobertura por contrato',
        icono: 'cobertura',
        titulo: 'Coberturas por área funcional',
        detalle: {
          campo: 'coberturas',
          titulo: 'Coberturas',
          singular: 'cobertura',
          clave: 'item',
          unicaPor: ['idAreaFuncional', 'idServicio'],
          columnas: [
            { key: 'idAreaFuncional', label: 'Id. área funcional' },
            { key: 'idServicio', label: 'Id. servicio' },
            { key: 'descripcion', label: 'Descripción' },
            { key: 'idTerceroCa', label: 'Id. tercero CA' },
            { key: 'reqAutor', label: 'Req. autor.' },
          ],
          campos: [
            { key: 'idAreaFuncional', label: 'Id. área funcional', tipo: 'select', options: opcionesDe(AREAS_FUNCIONALES_SEED, 'id', 'nombre'), requerido: true },
            { key: 'idServicio', label: 'Id. servicio', tipo: 'texto', requerido: true, maxLength: 15 },
            { key: 'descripcion', label: 'Descripción', tipo: 'texto', requerido: true },
            { key: 'idTerceroCa', label: 'Id. tercero CA', tipo: 'texto', maxLength: 15 },
            { key: 'reqAutor', label: 'Requiere autorización', tipo: 'select', options: opciones(['Sí', 'No']), requerido: true },
          ],
          nuevo: {
            idAreaFuncional: '', idServicio: '', descripcion: '', idTerceroCa: '', reqAutor: 'No',
          },
          nombreDe: (c) => `${c.idAreaFuncional} · ${c.idServicio}`,
        },
      },
    ],
    formularios: [
      {
        id: 'copiar-contrato',
        label: 'Copiar contrato',
        icono: 'copiar',
        titulo: 'Copiar contrato',
        etiquetaGuardar: 'Copiar',
        campos: [
          { key: 'idPlan', label: 'Id. plan destino', tipo: 'texto', requerido: true, maxLength: 10 },
          { key: 'tipoCopia', label: 'Tipo de copia', tipo: 'select', options: [{ value: '1', label: '1 - Total' }, { value: '2', label: '2 - Solo el plan, sin coberturas' }], requerido: true },
          { key: 'idTerceroCobrar', label: 'Id. tercero a cobrar', tipo: 'texto', maxLength: 15 },
        ],
        nuevo: { idPlan: '', tipoCopia: '1', idTerceroCobrar: '' },
        // Devuelve el plan nuevo; ConfigCatalogo lo crea (falla si el id ya existe).
        aplicar: (origen, v) => ({
          ...origen,
          idPlan: v.idPlan,
          nombre: `${origen.nombre} (copia)`,
          coberturas: v.tipoCopia === '1'
            ? origen.coberturas.map((c) => ({ ...c, idTerceroCa: v.idTerceroCobrar || c.idTerceroCa }))
            : [],
        }),
      },
      {
        id: 'copia-identica',
        label: 'Copia idéntica',
        icono: 'copiar',
        titulo: 'Copia idéntica',
        etiquetaGuardar: 'Copiar',
        campos: [
          { key: 'idTerceroOrigen', label: 'Id. tercero origen', tipo: 'texto', maxLength: 15 },
          { key: 'idPlanOrigen', label: 'Id. plan origen', tipo: 'texto', soloLectura: true },
          { key: 'idTerceroDestino', label: 'Id. tercero destino', tipo: 'texto', maxLength: 15 },
          { key: 'idPlan', label: 'Id. plan destino', tipo: 'texto', requerido: true, maxLength: 10 },
          { key: 'idTerceroCobrar', label: 'Id. tercero a cobrar', tipo: 'texto', maxLength: 15 },
          // Hasta 12 áreas funcionales: si se llenan, solo se copian las coberturas de esas áreas.
          ...Array.from({ length: 12 }, (_, i) => ({
            key: `area${i + 1}`, label: `Id. área funcional ${i + 1}`, tipo: 'texto', maxLength: 2,
          })),
          { key: 'idModeloDisponibilidad', label: 'Id. modelo de disponibilidad', tipo: 'texto', maxLength: 10 },
        ],
        nuevo: (origen) => ({
          idTerceroOrigen: '',
          idPlanOrigen: origen.idPlan,
          idTerceroDestino: '',
          idPlan: '',
          idTerceroCobrar: '',
          ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`area${i + 1}`, ''])),
          idModeloDisponibilidad: '',
        }),
        // Plan idéntico al de origen (mismo nombre), con otro id.
        aplicar: (origen, v) => {
          const areas = Array.from({ length: 12 }, (_, i) => v[`area${i + 1}`]).filter(Boolean);
          const tercero = v.idTerceroCobrar || v.idTerceroDestino;
          return {
            ...origen,
            idPlan: v.idPlan,
            idModeloPc: v.idModeloDisponibilidad || origen.idModeloPc,
            coberturas: origen.coberturas
              .filter((c) => areas.length === 0 || areas.includes(c.idAreaFuncional))
              .map((c) => ({ ...c, idTerceroCa: tercero || c.idTerceroCa })),
          };
        },
      },
    ],
  },

  // Maestro-detalle: cada moneda tiene sus vigencias (valor por fecha), que se
  // editan debajo de la tabla (ver `detalle`, lo dibuja ConfigCatalogoDetalle).
  monedas: {
    id: 'monedas',
    titulo: 'Monedas',
    singular: 'moneda',
    ordenInicial: 'codigo',
    columnas: [
      { key: 'codigo', label: 'Moneda' },
      { key: 'descripcion', label: 'Descripción' },
      { key: 'simbolo', label: 'Símbolo' },
    ],
    campos: [
      { key: 'codigo', label: 'Moneda', tipo: 'texto', requerido: true, clave: true, maxLength: 5 },
      { key: 'descripcion', label: 'Descripción', tipo: 'texto', requerido: true },
      { key: 'simbolo', label: 'Símbolo', tipo: 'texto', requerido: true, maxLength: 10 },
    ],
    nuevo: { codigo: '', descripcion: '', simbolo: '', vigencias: [] },
    nombreDe: (f) => f.descripcion,
    detalle: {
      campo: 'vigencias',
      titulo: 'Vigencias',
      singular: 'vigencia',
      columnas: [
        { key: 'item', label: 'Ítem', align: 'right' },
        { key: 'fecha', label: 'Fecha', render: (v) => fechaCorta(v.fecha) },
        {
          key: 'valor',
          label: 'Valor',
          align: 'right',
          render: (v) => Number(v.valor).toLocaleString('es-CO', { maximumFractionDigits: 4 }),
        },
      ],
      campos: [
        { key: 'fecha', label: 'Fecha', tipo: 'fecha', requerido: true },
        { key: 'valor', label: 'Valor', tipo: 'numero', requerido: true, positivo: true },
      ],
      nuevo: { fecha: '', valor: '' },
      // Cada vigencia es única por fecha dentro de su moneda.
      unicaPor: 'fecha',
      nombreDe: (v) => fechaCorta(v.fecha),
    },
  },

  // Tres niveles: Impuesto → Clases (a la derecha) → Valores de la clase
  // (debajo de las clases). `disposicion: 'lateral'` pone el detalle a la derecha.
  impuestos: {
    id: 'impuestos',
    titulo: 'Impuestos',
    singular: 'impuesto',
    ordenInicial: 'codigo',
    disposicion: 'lateral',
    columnas: [
      { key: 'codigo', label: 'Id. impuesto' },
      { key: 'descripcion', label: 'Descripción' },
    ],
    campos: [
      { key: 'codigo', label: 'Id. impuesto', tipo: 'texto', requerido: true, clave: true, maxLength: 10 },
      { key: 'descripcion', label: 'Descripción', tipo: 'texto', requerido: true },
    ],
    nuevo: { codigo: '', descripcion: '', clases: [] },
    nombreDe: (f) => f.descripcion,
    detalle: {
      campo: 'clases',
      titulo: 'Clases',
      singular: 'clase',
      clave: 'clase',
      columnas: [
        { key: 'clase', label: 'Id. clase' },
        { key: 'descripcion', label: 'Descripción' },
      ],
      campos: [
        { key: 'clase', label: 'Id. clase', tipo: 'texto', requerido: true, clave: true, maxLength: 10 },
        { key: 'descripcion', label: 'Descripción', tipo: 'texto', requerido: true },
      ],
      nuevo: { clase: '', descripcion: '', valores: [] },
      nombreDe: (c) => c.descripcion,
      detalle: {
        campo: 'valores',
        titulo: 'Valores',
        singular: 'valor',
        columnas: [
          { key: 'item', label: 'Ítem', render: (v) => String(v.item).padStart(3, '0') },
          { key: 'valor', label: 'Valor', align: 'right', render: (v) => formatoNumero(v.valor, 5) },
          { key: 'fechaInicial', label: 'F. inicial', grupo: 'Vigencia', render: (v) => fechaCorta(v.fechaInicial) },
          { key: 'fechaFinal', label: 'F. final', grupo: 'Vigencia', render: (v) => fechaCorta(v.fechaFinal) },
          { key: 'vlrInicial', label: 'Vlr. inicial', grupo: 'Montos', align: 'right', render: (v) => formatoNumero(v.vlrInicial, 2) },
          { key: 'vlrFinal', label: 'Vlr. final', grupo: 'Montos', align: 'right', render: (v) => formatoNumero(v.vlrFinal, 2) },
        ],
        campos: [
          { key: 'valor', label: 'Valor', tipo: 'numero', requerido: true, noNegativo: true },
          { key: 'fechaInicial', label: 'Fecha inicial', tipo: 'fecha', requerido: true },
          { key: 'fechaFinal', label: 'Fecha final', tipo: 'fecha' },
          { key: 'vlrInicial', label: 'Valor inicial (monto)', tipo: 'numero', requerido: true, noNegativo: true },
          { key: 'vlrFinal', label: 'Valor final (monto)', tipo: 'numero', noNegativo: true },
        ],
        nuevo: {
          valor: '', fechaInicial: '', fechaFinal: '', vlrInicial: 0, vlrFinal: '',
        },
        nombreDe: (v) => `${String(v.item).padStart(3, '0')}`,
        validar: (v) => {
          if (v.fechaFinal && v.fechaFinal < v.fechaInicial) return 'La fecha final no puede ser anterior a la inicial.';
          if (v.vlrFinal !== '' && v.vlrFinal < v.vlrInicial) return 'El valor final no puede ser menor que el inicial.';
          return null;
        },
      },
    },
  },

  // Catálogo de FCTSER: tipo de servicio (código jerárquico "01", "01-01"...) →
  // servicios de ese tipo (debajo de la tabla).
  'tipos-servicios': {
    id: 'tipos-servicios',
    titulo: 'Tipos de servicios',
    singular: 'tipo de servicio',
    ordenInicial: 'codigo',
    columnas: [
      { key: 'codigo', label: 'Código' },
      { key: 'descripcion', label: 'Tipo de servicio' },
    ],
    campos: [
      { key: 'codigo', label: 'Código', tipo: 'texto', requerido: true, clave: true, maxLength: 10 },
      { key: 'descripcion', label: 'Tipo de servicio', tipo: 'texto', requerido: true },
    ],
    nuevo: { codigo: '', descripcion: '', servicios: [] },
    nombreDe: (f) => f.descripcion,
    detalle: {
      campo: 'servicios',
      titulo: 'Servicios',
      singular: 'servicio',
      clave: 'servicio',
      columnas: [
        { key: 'servicio', label: 'Id. servicio' },
        { key: 'descripcion', label: 'Descripción' },
      ],
      campos: [
        { key: 'servicio', label: 'Id. servicio', tipo: 'texto', requerido: true, clave: true, maxLength: 10 },
        { key: 'descripcion', label: 'Descripción', tipo: 'texto', requerido: true },
      ],
      nuevo: { servicio: '', descripcion: '' },
      nombreDe: (s) => s.descripcion,
    },
  },

  // Catálogo de FDEP. El centro de costo es un código libre (el 4001 de la
  // pantalla original no está en el catálogo de centros de costo).
  dependencias: {
    id: 'dependencias',
    titulo: 'Dependencias',
    singular: 'dependencia',
    ordenInicial: 'codigo',
    columnas: [
      { key: 'codigo', label: 'Id. dependencia' },
      { key: 'descripcion', label: 'Dependencia' },
      { key: 'centroCosto', label: 'Centro de costo' },
      { key: 'ciudad', label: 'Ciudad', render: (f) => ciudadLabel(f.ciudad) },
    ],
    campos: [
      { key: 'codigo', label: 'Id. dependencia', tipo: 'texto', requerido: true, clave: true, maxLength: 10 },
      { key: 'descripcion', label: 'Dependencia', tipo: 'texto', requerido: true },
      { key: 'centroCosto', label: 'Centro de costo', tipo: 'texto', requerido: true, maxLength: 10 },
      {
        key: 'ciudad',
        label: 'Ciudad',
        tipo: 'select',
        options: CIUDADES.map((c) => ({ value: c.codigo, label: `${c.codigo} · ${c.nombre}` })),
        requerido: true,
      },
    ],
    nuevo: { codigo: '', descripcion: '', centroCosto: '', ciudad: '23001' },
    nombreDe: (f) => f.descripcion,
  },

  // Catálogo de ITBOD.
  // Tabla de bodegas. "Bodega para requisiciones" apunta a otra bodega del mismo
  // catálogo (por eso `campos` es una función de { filas }). Debajo, las
  // excepciones para reposiciones: por servicio, otra bodega de requisiciones.
  // Tipos de movimiento de inventario. "Tránsito" apunta a otro tipo de
  // movimiento del mismo catálogo (ej. 04 Entrada por compra → 96 Salida por
  // devolución a proveedores), por eso `campos` es una función de { filas }.
  // Tabla de ICLA. El tipo de artículo sale del catálogo de Tipos de artículo
  // (`relacionados`: ese catálogo se carga junto con este).
  // Subclases de una clase de medicamentos (la clase sale del catálogo Clases).
  // Tabla de IGRU: grupos de una subclase (que a su vez es de una clase). En el
  // formulario solo se elige la subclase: su clase se completa sola al guardar
  // (`completar`), porque el id de subclase ya es único.
  // Tabla de IFFA. El tipo de artículo sale del catálogo Tipos de artículo.
  // Tabla de ICCN. La última columna de la pantalla original estaba cortada
  // ("Ti…"): se asumió "Tipo de artículo", como en Clases y Formas farmacéuticas.
  // Tabla de IPAC.
  // Tabla de IUNI. La última columna de la pantalla original estaba cortada
  // ("Tipo Artí…"): se asumió "Tipo de artículo", como en Clases y Concentración.
  // Catálogo de ITGEN.
  'tipos-generico': {
    id: 'tipos-generico',
    titulo: 'Tipos de genéricos',
    singular: 'tipo de genérico',
    ordenInicial: 'tipo',
    columnas: [
      { key: 'tipo', label: 'Tipo genérico' },
      { key: 'descripcion', label: 'Descripción' },
    ],
    campos: [
      { key: 'tipo', label: 'Tipo genérico', tipo: 'texto', requerido: true, clave: true, maxLength: 5 },
      { key: 'descripcion', label: 'Descripción', tipo: 'texto', requerido: true },
    ],
    nuevo: { tipo: '', descripcion: '' },
    nombreDe: (f) => f.descripcion,
  },

  // Catálogo de IGEN. Clase → subclase → grupo son selectores en cascada: las
  // opciones de cada uno dependen del anterior (`options` como función de los
  // valores del formulario) y al cambiar uno se vacían los siguientes
  // (`reinicia`). Tipo de genérico y principio activo salen de sus catálogos.
  // En la pantalla original las columnas Tipo de genérico y Principio activo
  // quedaban cortadas a la derecha.
  // Tabla de IART: artículos, con debajo los "artículos que permiten
  // transformación" (otros artículos del mismo catálogo, menos él mismo). El tipo
  // de artículo y el genérico salen de sus catálogos. En la pantalla original
  // seguían más columnas a la derecha (cortadas).
  articulos: {
    id: 'articulos',
    titulo: 'Artículos',
    singular: 'artículo',
    ordenInicial: 'idArticulo',
    relacionados: ['tipos-articulo', 'genericos'],
    columnas: [
      { key: 'idArticulo', label: 'Id. artículo' },
      { key: 'descripcion', label: 'Descripción' },
      { key: 'tipoArticulo', label: 'Tipo de artículo', render: (f, ctx) => etiquetaDe(ctx.relacionados?.['tipos-articulo'] ?? [], 'tipo', 'descripcion', f.tipoArticulo) },
      { key: 'idGenerico', label: 'Id. genérico' },
      { key: 'invima', label: 'No. Invima' },
      { key: 'cum', label: 'Código CUM' },
      { key: 'atc', label: 'Código ATC' },
    ],
    campos: ({ relacionados: rel }) => [
      { key: 'idArticulo', label: 'Id. artículo', tipo: 'texto', requerido: true, clave: true, maxLength: 20 },
      { key: 'descripcion', label: 'Descripción', tipo: 'texto', requerido: true },
      { key: 'tipoArticulo', label: 'Tipo de artículo', tipo: 'select', options: opcionesDe(rel?.['tipos-articulo'] ?? [], 'tipo', 'descripcion'), requerido: true },
      { key: 'idGenerico', label: 'Genérico', tipo: 'select', options: [SIN_ASIGNAR, ...opcionesDe(rel?.genericos ?? [], 'idGenerico', 'descripcion')] },
      { key: 'invima', label: 'No. Invima', tipo: 'texto', maxLength: 30 },
      { key: 'cum', label: 'Código CUM', tipo: 'texto', maxLength: 30 },
      { key: 'atc', label: 'Código ATC', tipo: 'texto', maxLength: 15 },
    ],
    nuevo: {
      idArticulo: '', descripcion: '', tipoArticulo: '', idGenerico: '', invima: '', cum: '', atc: 'NA', transformables: [],
    },
    nombreDe: (f) => f.descripcion,
    detalle: {
      campo: 'transformables',
      titulo: 'Artículos que permiten transformación',
      singular: 'artículo transformado',
      clave: 'idTransformado',
      columnas: [
        { key: 'idTransformado', label: 'Id. artículo transformado' },
        { key: 'descripcion', label: 'Descripción', render: (t, ctx) => ctx.filas.find((a) => a.idArticulo === t.idTransformado)?.descripcion ?? '' },
      ],
      campos: ({ filas, maestro }) => [
        {
          key: 'idTransformado',
          label: 'Artículo transformado',
          tipo: 'select',
          options: opcionesDe(filas.filter((a) => a.idArticulo !== maestro?.idArticulo), 'idArticulo', 'descripcion'),
          requerido: true,
          clave: true,
        },
      ],
      nuevo: { idTransformado: '' },
      nombreDe: (t) => t.idTransformado,
    },
  },

  genericos: {
    id: 'genericos',
    titulo: 'Genéricos',
    singular: 'genérico',
    ordenInicial: 'idGenerico',
    relacionados: ['tipos-generico', 'clases', 'subclases', 'grupos', 'principios-activos'],
    columnas: [
      { key: 'idGenerico', label: 'Id. genérico' },
      { key: 'descripcion', label: 'Descripción' },
      { key: 'idClase', label: 'Clase' },
      { key: 'idSubclase', label: 'Subclase' },
      { key: 'idGrupo', label: 'Grupo' },
      { key: 'principioActivo', label: 'Principio activo', render: (f, ctx) => etiquetaDe(ctx.relacionados?.['principios-activos'] ?? [], 'idPrincipio', 'descripcion', f.principioActivo) },
      { key: 'tipoGenerico', label: 'Tipo de genérico', render: (f, ctx) => etiquetaDe(ctx.relacionados?.['tipos-generico'] ?? [], 'tipo', 'descripcion', f.tipoGenerico) },
    ],
    campos: ({ relacionados: rel }) => [
      { key: 'idGenerico', label: 'Id. genérico', tipo: 'texto', requerido: true, clave: true, maxLength: 15 },
      { key: 'descripcion', label: 'Descripción', tipo: 'texto', requerido: true },
      { key: 'tipoGenerico', label: 'Tipo de genérico', tipo: 'select', options: [SIN_ASIGNAR, ...opcionesDe(rel?.['tipos-generico'] ?? [], 'tipo', 'descripcion')] },
      { key: 'principioActivo', label: 'Principio activo', tipo: 'select', options: [SIN_ASIGNAR, ...opcionesDe(rel?.['principios-activos'] ?? [], 'idPrincipio', 'descripcion')] },
      {
        key: 'idClase',
        label: 'Clase',
        tipo: 'select',
        options: opcionesDe(rel?.clases ?? [], 'idClase', 'descripcion'),
        requerido: true,
        reinicia: ['idSubclase', 'idGrupo'],
      },
      {
        key: 'idSubclase',
        label: 'Subclase',
        tipo: 'select',
        options: (v) => opcionesDe((rel?.subclases ?? []).filter((s) => s.idClase === v.idClase), 'idSubclase', 'descripcion'),
        requerido: true,
        reinicia: ['idGrupo'],
      },
      {
        key: 'idGrupo',
        label: 'Grupo',
        tipo: 'select',
        options: (v) => opcionesDe((rel?.grupos ?? []).filter((g) => g.idClase === v.idClase && g.idSubclase === v.idSubclase), 'idGrupo', 'descripcion'),
        requerido: true,
      },
    ],
    nuevo: {
      idGenerico: '', descripcion: '', tipoGenerico: '', principioActivo: '', idClase: '', idSubclase: '', idGrupo: '',
    },
    nombreDe: (f) => f.descripcion,
  },

  'unidades-medida': {
    id: 'unidades-medida',
    titulo: 'Unidades de medida',
    singular: 'unidad de medida',
    ordenInicial: 'unidad',
    relacionados: ['tipos-articulo'],
    columnas: [
      { key: 'unidad', label: 'Unidad' },
      { key: 'descripcion', label: 'Descripción' },
      { key: 'tipoArticulo', label: 'Tipo de artículo', render: (f, ctx) => etiquetaDe(ctx.relacionados?.['tipos-articulo'] ?? [], 'tipo', 'descripcion', f.tipoArticulo) },
    ],
    campos: ({ relacionados }) => [
      { key: 'unidad', label: 'Unidad', tipo: 'texto', requerido: true, clave: true, maxLength: 10 },
      { key: 'descripcion', label: 'Descripción', tipo: 'texto', requerido: true },
      { key: 'tipoArticulo', label: 'Tipo de artículo', tipo: 'select', options: [SIN_ASIGNAR, ...opcionesDe(relacionados?.['tipos-articulo'] ?? [], 'tipo', 'descripcion')] },
    ],
    nuevo: { unidad: '', descripcion: '', tipoArticulo: '' },
    nombreDe: (f) => f.descripcion,
  },

  'principios-activos': {
    id: 'principios-activos',
    titulo: 'Principios activos',
    singular: 'principio activo',
    ordenInicial: 'idPrincipio',
    columnas: [
      { key: 'idPrincipio', label: 'Id. principio' },
      { key: 'descripcion', label: 'Descripción' },
    ],
    campos: [
      { key: 'idPrincipio', label: 'Id. principio', tipo: 'texto', requerido: true, clave: true, maxLength: 10 },
      { key: 'descripcion', label: 'Descripción', tipo: 'texto', requerido: true },
    ],
    nuevo: { idPrincipio: '', descripcion: '' },
    nombreDe: (f) => f.descripcion,
  },

  concentracion: {
    id: 'concentracion',
    titulo: 'Concentración',
    singular: 'concentración',
    ordenInicial: 'idConcentracion',
    relacionados: ['tipos-articulo'],
    columnas: [
      { key: 'idConcentracion', label: 'Id. concentración' },
      { key: 'descripcion', label: 'Descripción' },
      { key: 'tipoArticulo', label: 'Tipo de artículo', render: (f, ctx) => etiquetaDe(ctx.relacionados?.['tipos-articulo'] ?? [], 'tipo', 'descripcion', f.tipoArticulo) },
    ],
    campos: ({ relacionados }) => [
      { key: 'idConcentracion', label: 'Id. concentración', tipo: 'texto', requerido: true, clave: true, maxLength: 10 },
      { key: 'descripcion', label: 'Descripción', tipo: 'texto', requerido: true },
      { key: 'tipoArticulo', label: 'Tipo de artículo', tipo: 'select', options: [SIN_ASIGNAR, ...opcionesDe(relacionados?.['tipos-articulo'] ?? [], 'tipo', 'descripcion')] },
    ],
    nuevo: { idConcentracion: '', descripcion: '', tipoArticulo: '' },
    nombreDe: (f) => f.descripcion,
  },

  'formas-farmaceuticas': {
    id: 'formas-farmaceuticas',
    titulo: 'Formas farmacéuticas',
    singular: 'forma farmacéutica',
    ordenInicial: 'idForma',
    relacionados: ['tipos-articulo'],
    columnas: [
      { key: 'idForma', label: 'Id. forma' },
      { key: 'descripcion', label: 'Descripción' },
      { key: 'tipoArticulo', label: 'Tipo de artículo', render: (f, ctx) => etiquetaDe(ctx.relacionados?.['tipos-articulo'] ?? [], 'tipo', 'descripcion', f.tipoArticulo) },
    ],
    campos: ({ relacionados }) => [
      { key: 'idForma', label: 'Id. forma', tipo: 'texto', requerido: true, clave: true, maxLength: 5 },
      { key: 'descripcion', label: 'Descripción', tipo: 'texto', requerido: true },
      { key: 'tipoArticulo', label: 'Tipo de artículo', tipo: 'select', options: [SIN_ASIGNAR, ...opcionesDe(relacionados?.['tipos-articulo'] ?? [], 'tipo', 'descripcion')] },
    ],
    nuevo: { idForma: '', descripcion: '', tipoArticulo: '' },
    nombreDe: (f) => f.descripcion,
  },

  grupos: {
    id: 'grupos',
    titulo: 'Grupos',
    singular: 'grupo',
    ordenInicial: 'idGrupo',
    relacionados: ['clases', 'subclases'],
    columnas: [
      { key: 'idClase', label: 'Clase', render: (f, ctx) => etiquetaDe(ctx.relacionados?.clases ?? [], 'idClase', 'descripcion', f.idClase) },
      { key: 'idSubclase', label: 'Subclase', render: (f, ctx) => etiquetaDe(ctx.relacionados?.subclases ?? [], 'idSubclase', 'descripcion', f.idSubclase) },
      { key: 'idGrupo', label: 'Id. grupo' },
      { key: 'descripcion', label: 'Descripción' },
    ],
    campos: ({ relacionados }) => [
      { key: 'idSubclase', label: 'Subclase', tipo: 'select', options: opcionesDe(relacionados?.subclases ?? [], 'idSubclase', 'descripcion'), requerido: true, clave: true },
      { key: 'idGrupo', label: 'Id. grupo', tipo: 'texto', requerido: true, clave: true, maxLength: 10 },
      { key: 'descripcion', label: 'Descripción', tipo: 'texto', requerido: true },
    ],
    completar: (v, { relacionados }) => ({
      ...v,
      idClase: relacionados?.subclases?.find((s) => s.idSubclase === v.idSubclase)?.idClase ?? '',
    }),
    nuevo: { idClase: '', idSubclase: '', idGrupo: '', descripcion: '' },
    nombreDe: (f) => f.descripcion,
  },

  subclases: {
    id: 'subclases',
    titulo: 'Subclases',
    singular: 'subclase',
    ordenInicial: 'idSubclase',
    relacionados: ['clases'],
    columnas: [
      { key: 'idClase', label: 'Clase', render: (f, ctx) => etiquetaDe(ctx.relacionados?.clases ?? [], 'idClase', 'descripcion', f.idClase) },
      { key: 'idSubclase', label: 'Id. subclase' },
      { key: 'descripcion', label: 'Descripción' },
    ],
    campos: ({ relacionados }) => [
      { key: 'idClase', label: 'Clase', tipo: 'select', options: opcionesDe(relacionados?.clases ?? [], 'idClase', 'descripcion'), requerido: true },
      { key: 'idSubclase', label: 'Id. subclase', tipo: 'texto', requerido: true, clave: true, maxLength: 10 },
      { key: 'descripcion', label: 'Descripción', tipo: 'texto', requerido: true },
    ],
    nuevo: { idClase: '', idSubclase: '', descripcion: '' },
    nombreDe: (f) => f.descripcion,
  },

  clases: {
    id: 'clases',
    titulo: 'Clases',
    singular: 'clase',
    ordenInicial: 'idClase',
    relacionados: ['tipos-articulo'],
    columnas: [
      { key: 'idClase', label: 'Id. clase' },
      { key: 'descripcion', label: 'Descripción' },
      { key: 'tipoArticulo', label: 'Tipo de artículo', render: (f, ctx) => etiquetaDe(ctx.relacionados?.['tipos-articulo'] ?? [], 'tipo', 'descripcion', f.tipoArticulo) },
    ],
    campos: ({ relacionados }) => [
      { key: 'idClase', label: 'Id. clase', tipo: 'texto', requerido: true, clave: true, maxLength: 5 },
      { key: 'descripcion', label: 'Descripción', tipo: 'texto', requerido: true },
      { key: 'tipoArticulo', label: 'Tipo de artículo', tipo: 'select', options: [SIN_ASIGNAR, ...opcionesDe(relacionados?.['tipos-articulo'] ?? [], 'tipo', 'descripcion')] },
    ],
    nuevo: { idClase: '', descripcion: '', tipoArticulo: '' },
    nombreDe: (f) => f.descripcion,
  },

  // Catálogo de ITAR.
  'tipos-articulo': {
    id: 'tipos-articulo',
    titulo: 'Tipos de artículo',
    singular: 'tipo de artículo',
    ordenInicial: 'tipo',
    columnas: [
      { key: 'tipo', label: 'Tipo' },
      { key: 'descripcion', label: 'Descripción' },
      { key: 'pideVencimiento', label: 'Pide vencimiento', render: (f) => siNo(f.pideVencimiento) },
    ],
    campos: [
      { key: 'tipo', label: 'Tipo', tipo: 'texto', requerido: true, clave: true, maxLength: 5 },
      { key: 'descripcion', label: 'Descripción', tipo: 'texto', requerido: true },
      { key: 'pideVencimiento', label: 'Pide vencimiento', tipo: 'check' },
    ],
    nuevo: { tipo: '', descripcion: '', pideVencimiento: 0 },
    nombreDe: (f) => f.descripcion,
  },

  'tipos-movimiento': {
    id: 'tipos-movimiento',
    titulo: 'Tipos de movimiento',
    singular: 'tipo de movimiento',
    ordenInicial: 'codigo',
    columnas: [
      { key: 'activo', label: 'Estado', render: (f) => (Number(f.activo) === 1 ? 'Activo' : 'Inactivo') },
      { key: 'codigo', label: 'Código' },
      { key: 'nombre', label: 'Tipo de movimiento' },
      { key: 'tipo', label: 'Tipo' },
      { key: 'alterno', label: 'Tipo mov. alterno' },
      { key: 'transito', label: 'Tránsito', render: (f, ctx) => etiquetaDe(ctx.filas, 'codigo', 'nombre', f.transito) },
      { key: 'afectaCosto', label: 'Afecta costo', render: (f) => siNo(f.afectaCosto) },
    ],
    campos: ({ filas }) => [
      { key: 'codigo', label: 'Código', tipo: 'texto', requerido: true, clave: true, maxLength: 5 },
      { key: 'nombre', label: 'Tipo de movimiento', tipo: 'texto', requerido: true },
      { key: 'tipo', label: 'Tipo', tipo: 'select', options: opciones(['Crédito', 'Débito']), requerido: true },
      { key: 'alterno', label: 'Tipo mov. alterno', tipo: 'texto', maxLength: 5 },
      { key: 'transito', label: 'Tránsito', tipo: 'select', options: [SIN_ASIGNAR, ...opcionesDe(filas, 'codigo', 'nombre')] },
      { key: 'afectaCosto', label: 'Afecta costo', tipo: 'check' },
      { key: 'activo', label: 'Activo', tipo: 'check' },
    ],
    nuevo: {
      codigo: '', nombre: '', tipo: '', alterno: '', transito: '', afectaCosto: 1, activo: 1,
    },
    nombreDe: (f) => f.nombre,
  },

  bodegas: {
    id: 'bodegas',
    titulo: 'Bodegas',
    singular: 'bodega',
    ordenInicial: 'codigo',
    columnas: [
      { key: 'activa', label: 'Activa', render: (f) => siNo(f.activa) },
      { key: 'codigo', label: 'Id. bodega' },
      { key: 'nombre', label: 'Bodega' },
      { key: 'areaFuncional', label: 'Área funcional', render: (f) => etiquetaDe(AREAS_FUNCIONALES_SEED, 'id', 'nombre', f.areaFuncional) },
      { key: 'centroCosto', label: 'Centro de costo', render: (f) => etiquetaDe(CENTROS_COSTO_SEED, 'codigo', 'nombre', f.centroCosto) },
      { key: 'bodegaRequisicion', label: 'Bodega para requisiciones', render: (f, ctx) => etiquetaDe(ctx.filas, 'codigo', 'nombre', f.bodegaRequisicion) },
    ],
    campos: ({ filas }) => [
      { key: 'codigo', label: 'Id. bodega', tipo: 'texto', requerido: true, clave: true, maxLength: 5 },
      { key: 'nombre', label: 'Bodega', tipo: 'texto', requerido: true },
      { key: 'areaFuncional', label: 'Área funcional', tipo: 'select', options: [SIN_ASIGNAR, ...opcionesDe(AREAS_FUNCIONALES_SEED, 'id', 'nombre')] },
      { key: 'centroCosto', label: 'Centro de costo', tipo: 'select', options: [SIN_ASIGNAR, ...opcionesDe(CENTROS_COSTO_SEED, 'codigo', 'nombre')] },
      { key: 'bodegaRequisicion', label: 'Bodega para requisiciones', tipo: 'select', options: [SIN_ASIGNAR, ...opcionesDe(filas, 'codigo', 'nombre')] },
      { key: 'activa', label: 'Activa', tipo: 'check' },
    ],
    nuevo: {
      codigo: '', nombre: '', areaFuncional: '', centroCosto: '', bodegaRequisicion: '', activa: 1, excepciones: [],
    },
    nombreDe: (f) => f.nombre,
    detalle: {
      campo: 'excepciones',
      titulo: 'Excepciones para reposiciones',
      singular: 'excepción',
      clave: 'servicio',
      columnas: [
        { key: 'servicio', label: 'Id. servicio' },
        { key: 'nombre', label: 'Nombre' },
        { key: 'bodegaRequisicion', label: 'Bodega para requisiciones', render: (e, ctx) => etiquetaDe(ctx.filas, 'codigo', 'nombre', e.bodegaRequisicion) },
      ],
      campos: ({ filas }) => [
        { key: 'servicio', label: 'Id. servicio', tipo: 'texto', requerido: true, clave: true, maxLength: 10 },
        { key: 'nombre', label: 'Nombre', tipo: 'texto', requerido: true },
        { key: 'bodegaRequisicion', label: 'Bodega para requisiciones', tipo: 'select', options: opcionesDe(filas, 'codigo', 'nombre'), requerido: true },
      ],
      nuevo: { servicio: '', nombre: '', bodegaRequisicion: '' },
      nombreDe: (e) => e.nombre,
    },
  },

  'tipos-bodega': {
    id: 'tipos-bodega',
    titulo: 'Tipos de bodega',
    singular: 'tipo de bodega',
    ordenInicial: 'tipo',
    columnas: [
      { key: 'tipo', label: 'Tipo' },
      { key: 'descripcion', label: 'Descripción' },
    ],
    campos: [
      { key: 'tipo', label: 'Tipo', tipo: 'texto', requerido: true, clave: true, maxLength: 5 },
      { key: 'descripcion', label: 'Descripción', tipo: 'texto', requerido: true },
    ],
    nuevo: { tipo: '', descripcion: '' },
    nombreDe: (f) => f.descripcion,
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

  // Seguridad por tabla: catálogo TSEG del sistema anterior (tipos de seguridad
  // por tabla). La descripción es opcional: el único registro original no la trae.
  'tipos-seguridad': {
    id: 'tipos-seguridad',
    titulo: 'Catálogo de TSEG',
    singular: 'tipo de seguridad',
    ordenInicial: 'tipo',
    columnas: [
      { key: 'tipo', label: 'Tipo' },
      { key: 'descripcion', label: 'Descripción' },
    ],
    campos: [
      { key: 'tipo', label: 'Tipo', tipo: 'texto', requerido: true, clave: true, maxLength: 10 },
      { key: 'descripcion', label: 'Descripción', tipo: 'texto' },
    ],
    nuevo: { tipo: '', descripcion: '' },
    nombreDe: (f) => f.tipo,
  },

  // Estaciones → Impresoras: tabla de impresoras (Id. y descripción). La pantalla
  // original venía vacía y mostraba el nombre de la estación en el encabezado;
  // aquí no hay concepto de estación todavía, así que es una sola lista.
  impresoras: {
    id: 'impresoras',
    titulo: 'Tabla de impresoras',
    singular: 'impresora',
    ordenInicial: 'idImpresora',
    columnas: [
      { key: 'idImpresora', label: 'Id. impresora' },
      { key: 'descripcion', label: 'Descripción impresora' },
    ],
    campos: [
      { key: 'idImpresora', label: 'Id. impresora', tipo: 'texto', requerido: true, clave: true, maxLength: 40 },
      { key: 'descripcion', label: 'Descripción impresora', tipo: 'texto' },
    ],
    nuevo: { idImpresora: '', descripcion: '' },
    nombreDe: (f) => f.idImpresora,
  },

  // Estaciones → Ubicaciones físicas: dónde está cada computador (área funcional,
  // centro de costo) y si es una caja o maneja bodega. Los códigos "Tip. man. bod."
  // (E/A) no se conocen todos, así que quedan como texto libre.
  'ubicaciones-fisicas': {
    id: 'ubicaciones-fisicas',
    titulo: 'Catálogo de ubicación de equipos',
    singular: 'ubicación',
    ordenInicial: 'nombreComputador',
    densa: true,
    columnas: [
      { key: 'compania', label: 'CIA' },
      { key: 'nombreComputador', label: 'Nombre computador' },
      { key: 'idAreaFuncional', label: 'Id. área funcional' },
      { key: 'centroCosto', label: 'C. costo' },
      { key: 'subCentroCosto', label: 'Sub C. costo' },
      { key: 'esCaja', label: '¿Es caja?', render: (f) => siNo(f.esCaja) },
      { key: 'codCaja', label: 'Cód. caja' },
      { key: 'tipoManejoBodega', label: 'Tip. man. bod.' },
      { key: 'manejaBodega', label: 'Maneja bodega', render: (f) => siNo(f.manejaBodega) },
      { key: 'bodega', label: 'Bodega' },
    ],
    campos: [
      { key: 'compania', label: 'CIA', tipo: 'texto', requerido: true, clave: true, maxLength: 2 },
      { key: 'nombreComputador', label: 'Nombre computador', tipo: 'texto', requerido: true, clave: true, maxLength: 40 },
      { key: 'idAreaFuncional', label: 'Id. área funcional', tipo: 'texto', maxLength: 10 },
      { key: 'centroCosto', label: 'C. costo', tipo: 'texto', maxLength: 10 },
      { key: 'subCentroCosto', label: 'Sub C. costo', tipo: 'texto', maxLength: 10 },
      { key: 'esCaja', label: '¿Es caja?', tipo: 'check' },
      { key: 'codCaja', label: 'Cód. caja', tipo: 'texto', maxLength: 10 },
      { key: 'tipoManejoBodega', label: 'Tip. man. bod.', tipo: 'texto', maxLength: 2 },
      { key: 'manejaBodega', label: 'Maneja bodega', tipo: 'check' },
      { key: 'bodega', label: 'Bodega', tipo: 'texto', maxLength: 10 },
    ],
    nuevo: {
      compania: '02', nombreComputador: '', idAreaFuncional: '', centroCosto: '', subCentroCosto: '',
      esCaja: 0, codCaja: '', tipoManejoBodega: '', manejaBodega: 0, bodega: '',
    },
    nombreDe: (f) => f.nombreComputador,
  },

  // Estaciones → Asignación de impresoras: qué impresora usa cada procedimiento
  // (la clave original era Estación/Procedimiento/Impresora; sin concepto de
  // estación todavía, la clave es Procedimiento + Impresora). La pantalla
  // original venía vacía.
  'asignacion-impresoras': {
    id: 'asignacion-impresoras',
    titulo: 'Asignación de impresoras',
    singular: 'asignación',
    ordenInicial: 'idProcedimiento',
    columnas: [
      { key: 'idProcedimiento', label: 'Id. procedimiento' },
      { key: 'idImpresora', label: 'Id. impresora' },
    ],
    campos: [
      { key: 'idProcedimiento', label: 'Id. procedimiento', tipo: 'texto', requerido: true, clave: true, maxLength: 40 },
      { key: 'idImpresora', label: 'Id. impresora', tipo: 'texto', requerido: true, clave: true, maxLength: 40 },
    ],
    nuevo: { idProcedimiento: '', idImpresora: '' },
    nombreDe: (f) => `${f.idProcedimiento} · ${f.idImpresora}`,
  },

  // Procedimientos y controles (Seguridad): maestro-detalle. Cada procedimiento
  // (una pantalla del sistema) tiene sus controles (botones, campos, listas...),
  // con un código de tipo de 1 letra del sistema anterior, que se deja libre (no se
  // conocen todos). Son los que luego se conceden o deniegan por grupo/usuario.
  procedimientos: {
    id: 'procedimientos',
    titulo: 'Procedimientos',
    singular: 'procedimiento',
    ordenInicial: 'idProcedimiento',
    columnas: [
      { key: 'idProcedimiento', label: 'Id. procedimiento' },
      { key: 'descripcion', label: 'Descripción' },
    ],
    campos: [
      { key: 'idProcedimiento', label: 'Id. procedimiento', tipo: 'texto', requerido: true, clave: true, maxLength: 40 },
      { key: 'descripcion', label: 'Descripción', tipo: 'texto', requerido: true },
    ],
    nuevo: { idProcedimiento: '', descripcion: '', controles: [] },
    nombreDe: (f) => f.idProcedimiento,
    detalle: {
      campo: 'controles',
      titulo: 'Controles',
      singular: 'control',
      clave: 'control',
      columnas: [
        { key: 'control', label: 'Control' },
        { key: 'tipo', label: 'Tipo' },
      ],
      campos: [
        { key: 'control', label: 'Control', tipo: 'texto', requerido: true, clave: true, maxLength: 40 },
        { key: 'tipo', label: 'Tipo', tipo: 'texto', requerido: true, maxLength: 3 },
      ],
      nuevo: { control: '', tipo: '' },
      nombreDe: (c) => c.control,
    },
  },

  // Usuarios (Seguridad). Los botones "Acceso x datos" y "Sede asignadas" de la
  // pantalla original son subpantallas por usuario: acá, opciones del menú "⋯" de
  // cada fila que abren su lista en un modal (`subpantallas`). La clave es compañía
  // + usuario. El último acceso lo lleva el sistema (no está en el formulario). El
  // grupo es texto libre: el catálogo de Grupos solo trae los grupos conocidos, y
  // estos usuarios usan otros (MEDI, RADI...). Las 2 pestañas (por usuario / por
  // nombre) eran solo el orden.
  usuarios: {
    id: 'usuarios',
    titulo: 'Usuarios',
    singular: 'usuario',
    ordenInicial: 'usuario',
    densa: true,
    filtros: [
      { key: 'grupo', placeholder: 'Todos los grupos', options: (filas) => valoresUnicos(filas, 'grupo') },
      { key: 'estado', placeholder: 'Todos los estados', options: () => opciones(ESTADOS_USUARIO) },
    ],
    columnas: [
      { key: 'compania', label: 'Cía.' },
      { key: 'usuario', label: 'Usuario' },
      { key: 'nombre', label: 'Nombre', recortar: true, minAncho: 260 },
      { key: 'grupo', label: 'Grupo' },
      { key: 'tipo', label: 'Tipo' },
      { key: 'idMedico', label: 'Id. médico' },
      { key: 'fechaCreacion', label: 'Fecha creación', render: (f) => fechaCorta(f.fechaCreacion) },
      { key: 'ultimoAccesoFecha', label: 'Fecha', grupo: 'Último acceso', render: (f) => fechaCorta(f.ultimoAccesoFecha) },
      { key: 'ultimoAccesoHora', label: 'Hora', grupo: 'Último acceso' },
      { key: 'estado', label: 'Estado' },
    ],
    campos: [
      { key: 'compania', label: 'Compañía', tipo: 'select', options: [{ value: '02', label: '02' }], requerido: true, clave: true },
      { key: 'usuario', label: 'Usuario', tipo: 'texto', requerido: true, clave: true, maxLength: 20 },
      { key: 'nombre', label: 'Nombre', tipo: 'texto', requerido: true },
      { key: 'grupo', label: 'Grupo', tipo: 'texto', requerido: true, maxLength: 10 },
      { key: 'tipo', label: 'Tipo', tipo: 'select', options: opciones(['M', 'I']), requerido: true },
      { key: 'idMedico', label: 'Id. médico', tipo: 'texto', maxLength: 20 },
      { key: 'fechaCreacion', label: 'Fecha de creación', tipo: 'fecha', requerido: true },
      { key: 'estado', label: 'Estado', tipo: 'select', options: opciones(ESTADOS_USUARIO), requerido: true },
    ],
    nuevo: {
      compania: '02', usuario: '', nombre: '', grupo: '', tipo: 'I', idMedico: '', fechaCreacion: '', estado: 'Activo',
      ultimoAccesoFecha: '', ultimoAccesoHora: '', sedes: [], accesosDatos: [],
    },
    nombreDe: (f) => f.usuario,
    subpantallas: [
      {
        id: 'acceso-datos',
        label: 'Acceso por datos',
        icono: 'datos',
        titulo: 'Acceso por datos',
        detalle: {
          campo: 'accesosDatos',
          titulo: 'Acceso por datos',
          singular: 'acceso',
          unicaPor: ['tabla', 'campo', 'dato'],
          columnas: [
            { key: 'tabla', label: 'Tabla' },
            { key: 'campo', label: 'Campo' },
            { key: 'dato', label: 'Dato' },
            { key: 'acceso', label: 'Acceso' },
          ],
          campos: [
            { key: 'tabla', label: 'Tabla', tipo: 'texto', requerido: true, maxLength: 20 },
            { key: 'campo', label: 'Campo', tipo: 'texto', requerido: true, maxLength: 30 },
            { key: 'dato', label: 'Dato', tipo: 'texto', requerido: true, maxLength: 40 },
            { key: 'acceso', label: 'Acceso', tipo: 'select', options: opciones(['Concedido', 'Denegado']), requerido: true },
          ],
          nuevo: { tabla: '', campo: '', dato: '', acceso: 'Concedido' },
          nombreDe: (a) => `${a.tabla}.${a.campo} = ${a.dato}`,
        },
      },
      {
        id: 'sedes',
        label: 'Sedes asignadas',
        icono: 'sedes',
        titulo: 'Sedes asignadas',
        detalle: {
          campo: 'sedes',
          titulo: 'Sedes asignadas',
          singular: 'sede',
          clave: 'idSede',
          columnas: [
            { key: 'idSede', label: 'Id. sede' },
            { key: 'nombreSede', label: 'Nombre sede' },
            { key: 'estado', label: 'Estado' },
          ],
          campos: [
            { key: 'idSede', label: 'Id. sede', tipo: 'texto', requerido: true, clave: true, maxLength: 5 },
            { key: 'nombreSede', label: 'Nombre sede', tipo: 'texto', requerido: true },
            { key: 'estado', label: 'Estado', tipo: 'select', options: opciones(ESTADOS_USUARIO), requerido: true },
          ],
          nuevo: { idSede: '', nombreSede: '', estado: 'Activo' },
          nombreDe: (s) => `${s.idSede} · ${s.nombreSede}`,
        },
      },
    ],
  },

  // Grupos de usuarios (Seguridad): maestro-detalle. Cada grupo tiene sus
  // permisos por procedimiento + control (Concedido/Denegado); esa combinación no
  // se repite dentro de un grupo. Las pestañas "Por grupo"/"Por nombre" de la
  // pantalla original eran solo el orden: acá se ordena por encabezado. Los botones
  // Prefijos/Reportes/Administradoras x grupo y Acceso x datos abrían otras pantallas
  // (pendientes).
  'grupos-usuarios': {
    id: 'grupos-usuarios',
    titulo: 'Grupos de usuarios',
    singular: 'grupo',
    ordenInicial: 'grupo',
    columnas: [
      { key: 'grupo', label: 'Grupo' },
      { key: 'nombre', label: 'Nombre' },
    ],
    campos: [
      { key: 'grupo', label: 'Grupo', tipo: 'texto', requerido: true, clave: true, maxLength: 10 },
      { key: 'nombre', label: 'Nombre', tipo: 'texto', requerido: true },
    ],
    nuevo: { grupo: '', nombre: '', permisos: [] },
    nombreDe: (f) => f.nombre,
    detalle: {
      campo: 'permisos',
      titulo: 'Permisos',
      singular: 'permiso',
      unicaPor: ['procedimiento', 'control'],
      columnas: [
        { key: 'procedimiento', label: 'Id. procedimiento' },
        { key: 'control', label: 'Control' },
        {
          key: 'permiso',
          label: 'Permiso',
          claseCelda: (p) => `cfg-celda-estado cfg-estado-${p.permiso === 'Concedido' ? 'concedido' : 'denegado'}`,
        },
      ],
      campos: [
        { key: 'procedimiento', label: 'Id. procedimiento', tipo: 'texto', requerido: true, maxLength: 40 },
        { key: 'control', label: 'Control', tipo: 'texto', requerido: true, maxLength: 40 },
        { key: 'permiso', label: 'Permiso', tipo: 'select', options: opciones(['Concedido', 'Denegado']), requerido: true },
      ],
      nuevo: { procedimiento: '', control: '', permiso: 'Concedido' },
      nombreDe: (p) => `${p.procedimiento} · ${p.control}`,
    },
  },

  // Solicitudes de acceso (SSAC, Seguridad): usuarios que pidieron acceso a un
  // control de pantalla. El estado sale de la visualización: `Disable` = denegado,
  // `Enable`/`Hide` = concedido (no es un dato aparte). Conceder/Denegar cambian
  // solo la visualización. Las cifras de solicitudes y las fechas las lleva el
  // sistema: no están en el formulario, pero se conservan al editar. Los filtros
  // reemplazan al botón "Buscar" y a las 4 pestañas (orden) de la pantalla original.
  'solicitudes-acceso': {
    id: 'solicitudes-acceso',
    titulo: 'Solicitudes de acceso',
    singular: 'solicitud',
    ordenInicial: 'procedimiento',
    densa: true,
    filtros: [
      {
        key: 'estado',
        placeholder: 'Todas',
        inicial: 'denegado',
        valor: estadoSolicitud,
        options: () => [{ value: 'denegado', label: 'Denegadas' }, { value: 'concedido', label: 'Concedidas' }],
      },
      { key: 'procedimiento', placeholder: 'Todos los procedimientos', options: (filas) => valoresUnicos(filas, 'procedimiento') },
      { key: 'grupo', placeholder: 'Todos los grupos', options: (filas) => valoresUnicos(filas, 'grupo') },
      { key: 'usuario', placeholder: 'Todos los usuarios', options: (filas) => valoresUnicos(filas, 'usuario') },
    ],
    columnas: [
      {
        key: 'estado',
        label: 'Estado',
        render: (f) => (estadoSolicitud(f) === 'denegado' ? 'Denegada' : 'Concedida'),
        claseCelda: (f) => `cfg-celda-estado cfg-estado-${estadoSolicitud(f)}`,
      },
      { key: 'procedimiento', label: 'Procedimiento' },
      { key: 'control', label: 'Control' },
      { key: 'descripcion', label: 'Descripción', recortar: true },
      { key: 'visualizacion', label: 'Visualización' },
      { key: 'grupo', label: 'Grupo' },
      { key: 'usuario', label: 'Usuario', grupo: 'Usuario' },
      { key: 'nombreUsuario', label: 'Nombre', grupo: 'Usuario', recortar: true },
      { key: 'solicitudes', label: 'Solicitudes', align: 'right' },
      { key: 'primeraFecha', label: 'Fecha', grupo: 'Primera solicitud', render: (f) => fechaCorta(f.primeraFecha) },
      { key: 'primeraHora', label: 'Hora', grupo: 'Primera solicitud' },
      { key: 'ultimaFecha', label: 'Fecha', grupo: 'Última solicitud', render: (f) => fechaCorta(f.ultimaFecha) },
    ],
    campos: [
      { key: 'procedimiento', label: 'Procedimiento', tipo: 'texto', requerido: true, clave: true, maxLength: 40 },
      { key: 'control', label: 'Control', tipo: 'texto', requerido: true, clave: true, maxLength: 40 },
      { key: 'descripcion', label: 'Descripción', tipo: 'texto' },
      { key: 'visualizacion', label: 'Visualización', tipo: 'select', options: opciones(VISUALIZACIONES), requerido: true },
      { key: 'grupo', label: 'Grupo', tipo: 'texto', requerido: true, clave: true, maxLength: 15 },
      { key: 'usuario', label: 'Usuario', tipo: 'texto', requerido: true, clave: true, maxLength: 20 },
      { key: 'nombreUsuario', label: 'Nombre del usuario', tipo: 'texto' },
    ],
    nuevo: {
      procedimiento: '', control: '', descripcion: '', visualizacion: 'Disable', grupo: '', usuario: '', nombreUsuario: '',
      solicitudes: 0, primeraFecha: '', primeraHora: '', ultimaFecha: '',
    },
    nombreDe: (f) => `${f.procedimiento} · ${f.control} (${f.usuario})`,
    acciones: [
      {
        id: 'conceder', label: 'Conceder acceso', icono: 'conceder', visible: (f) => estadoSolicitud(f) === 'denegado', aplicar: (f) => ({ ...f, visualizacion: 'Enable' }),
      },
      {
        id: 'denegar', label: 'Denegar acceso', icono: 'denegar', tone: 'warn', visible: (f) => estadoSolicitud(f) === 'concedido', aplicar: (f) => ({ ...f, visualizacion: 'Disable' }),
      },
    ],
  },

  // Objetos del sistema (catálogo de objetos SQL): maestro-detalle de solo
  // edición. Los objetos y sus columnas salen del esquema de la base de datos
  // (no se crean ni se borran acá); lo único que se mantiene es la descripción.
  // El nombre y el tipo se ven al editar pero quedan bloqueados (`clave`).
  'objetos-sistema': {
    id: 'objetos-sistema',
    titulo: 'Objetos del sistema',
    singular: 'objeto',
    ordenInicial: 'objeto',
    soloEditar: true,
    columnas: [
      { key: 'objeto', label: 'Objeto' },
      { key: 'descripcion', label: 'Descripción' },
      { key: 'tipo', label: 'Tipo' },
    ],
    campos: [
      { key: 'objeto', label: 'Objeto', tipo: 'texto', clave: true },
      { key: 'tipo', label: 'Tipo', tipo: 'texto', clave: true },
      { key: 'descripcion', label: 'Descripción', tipo: 'textarea', filas: 3, maxLength: 500 },
    ],
    nuevo: { objeto: '', descripcion: '', tipo: 'TABLA', columnas: [] },
    nombreDe: (f) => f.objeto,
    detalle: {
      campo: 'columnas',
      titulo: 'Columnas',
      singular: 'columna',
      clave: 'columna',
      soloEditar: true,
      columnas: [
        { key: 'columna', label: 'Columna' },
        { key: 'descripcion', label: 'Descripción' },
      ],
      campos: [
        { key: 'columna', label: 'Columna', tipo: 'texto', clave: true },
        { key: 'descripcion', label: 'Descripción', tipo: 'textarea', filas: 3, maxLength: 500 },
      ],
      nuevo: { columna: '', descripcion: '' },
      nombreDe: (f) => f.columna,
    },
  },

  // Defaults: valor por defecto de un campo de una tabla (pestaña "Por
  // Tabla/Campo" de la pantalla original). El tipo es texto corto: no se conocen
  // los códigos de tipo del sistema anterior.
  defaults: {
    id: 'defaults',
    titulo: 'Defaults',
    singular: 'default',
    ordenInicial: 'tabla',
    columnas: [
      { key: 'tabla', label: 'Tabla' },
      { key: 'campo', label: 'Campo' },
      { key: 'tipo', label: 'Tipo' },
      { key: 'valor', label: 'Default (string)' },
      { key: 'observaciones', label: 'Observaciones', recortar: true, render: (f) => f.observaciones.replace(/\s+/g, ' ') },
    ],
    campos: [
      { key: 'tabla', label: 'Tabla', tipo: 'texto', requerido: true, clave: true, maxLength: 20 },
      { key: 'campo', label: 'Campo', tipo: 'texto', requerido: true, clave: true, maxLength: 30 },
      { key: 'tipo', label: 'Tipo', tipo: 'texto', requerido: true, maxLength: 10 },
      { key: 'valor', label: 'Default (string)', tipo: 'texto' },
      { key: 'observaciones', label: 'Observaciones', tipo: 'textarea', filas: 4 },
    ],
    nuevo: { tabla: '', campo: '', tipo: '', valor: '', observaciones: '' },
    nombreDe: (f) => `${f.tabla}.${f.campo}`,
  },

  // Reportes AG (USRAG): reportes por módulo, en orden de secuencia. La clave es
  // módulo + secuencia + reporte (la 2.ª pestaña de la pantalla original). Módulo
  // es texto libre: no se conoce el catálogo de módulos.
  'reportes-ag': {
    id: 'reportes-ag',
    titulo: 'Reportes AG',
    singular: 'reporte',
    ordenInicial: 'idModulo',
    columnas: [
      { key: 'idModulo', label: 'Id. módulo' },
      { key: 'secuencia', label: 'Secuencia', align: 'right' },
      { key: 'idReporte', label: 'Id. reporte' },
      { key: 'descripcion', label: 'Descripción' },
    ],
    campos: [
      { key: 'idModulo', label: 'Id. módulo', tipo: 'texto', requerido: true, clave: true, maxLength: 10 },
      { key: 'secuencia', label: 'Secuencia', tipo: 'numero', requerido: true, clave: true, entero: true, positivo: true },
      { key: 'idReporte', label: 'Id. reporte', tipo: 'texto', requerido: true, clave: true, maxLength: 20 },
      { key: 'descripcion', label: 'Descripción', tipo: 'texto', requerido: true },
    ],
    nuevo: { idModulo: '', secuencia: 1, idReporte: '', descripcion: '' },
    nombreDe: (f) => f.idReporte,
  },

  // Catálogo de mensajes: textos reutilizables por id. El texto es largo y de
  // varias líneas (campo `textarea`); en la tabla se ve en una línea recortada.
  mensajes: {
    id: 'mensajes',
    titulo: 'Mensajes',
    singular: 'mensaje',
    ordenInicial: 'idMensaje',
    columnas: [
      { key: 'idMensaje', label: 'Id. mensaje' },
      { key: 'texto', label: 'Texto', recortar: true, render: (f) => f.texto.replace(/\s+/g, ' ') },
    ],
    campos: [
      { key: 'idMensaje', label: 'Id. mensaje', tipo: 'texto', requerido: true, clave: true, maxLength: 30 },
      { key: 'texto', label: 'Texto', tipo: 'textarea', requerido: true },
    ],
    nuevo: { idMensaje: '', texto: '' },
    nombreDe: (f) => f.idMensaje,
  },

  // Noticias (NOTI): avisos por sistema/módulo, activables. Sistema y módulo son
  // texto libre (solo se conoce AGILIS).
  noticias: {
    id: 'noticias',
    titulo: 'Noticias',
    singular: 'noticia',
    ordenInicial: 'idNoticia',
    filtros: [
      {
        key: 'activo',
        placeholder: 'Todas',
        options: () => [{ value: '1', label: 'Activas' }, { value: '0', label: 'Inactivas' }],
      },
    ],
    columnas: [
      { key: 'idNoticia', label: 'Id. noticia' },
      { key: 'fecha', label: 'Fecha', render: (f) => fechaCorta(f.fecha) },
      { key: 'activo', label: 'Activo', render: (f) => siNo(f.activo) },
      { key: 'noticia', label: 'Noticia' },
      { key: 'sistema', label: 'Sistema' },
      { key: 'modulo', label: 'Módulo' },
    ],
    campos: [
      { key: 'idNoticia', label: 'Id. noticia', tipo: 'texto', requerido: true, clave: true, maxLength: 8 },
      { key: 'fecha', label: 'Fecha', tipo: 'fecha', requerido: true },
      { key: 'noticia', label: 'Noticia', tipo: 'texto', requerido: true },
      { key: 'sistema', label: 'Sistema', tipo: 'texto', requerido: true, maxLength: 20 },
      { key: 'modulo', label: 'Módulo', tipo: 'texto', maxLength: 20 },
      { key: 'activo', label: 'Activo', tipo: 'check' },
    ],
    nuevo: { idNoticia: '', fecha: '', noticia: '', sistema: '', modulo: '', activo: 1 },
    nombreDe: (f) => f.idNoticia,
  },

  // Tabla genérica: valores de apoyo agrupados por tabla y campo (ej. acrónimos
  // clínicos). La tabla es texto libre, para poder crear tablas nuevas.
  'tabla-generica': {
    id: 'tabla-generica',
    titulo: 'Tabla genérica',
    singular: 'registro',
    ordenInicial: 'codigo',
    filtros: [
      {
        key: 'tabla',
        placeholder: 'Todas las tablas',
        options: (filas) => [...new Set(filas.map((f) => f.tabla))].sort().map((t) => ({ value: t, label: t })),
      },
    ],
    columnas: [
      { key: 'tabla', label: 'Tabla' },
      { key: 'campo', label: 'Campo' },
      { key: 'codigo', label: 'Código' },
      { key: 'descripcion', label: 'Descripción' },
      { key: 'valor1', label: 'Valor 1', align: 'right', render: (f) => formatoNumero(f.valor1, 2) },
      { key: 'dato1', label: 'Dato 1' },
      { key: 'dato2', label: 'Dato 2' },
    ],
    campos: [
      { key: 'tabla', label: 'Tabla', tipo: 'texto', requerido: true, clave: true, maxLength: 20 },
      { key: 'campo', label: 'Campo', tipo: 'texto', requerido: true, clave: true, maxLength: 20 },
      { key: 'codigo', label: 'Código', tipo: 'texto', requerido: true, clave: true, maxLength: 20 },
      { key: 'descripcion', label: 'Descripción', tipo: 'texto', requerido: true },
      { key: 'valor1', label: 'Valor 1', tipo: 'numero', requerido: true, noNegativo: true },
      { key: 'dato1', label: 'Dato 1', tipo: 'texto' },
      { key: 'dato2', label: 'Dato 2', tipo: 'texto' },
    ],
    nuevo: { tabla: '', campo: '', codigo: '', descripcion: '', valor1: 0, dato1: '', dato2: '' },
    nombreDe: (f) => f.codigo,
  },

  // Variables por tabla (catálogo de variables de cada tabla del sistema). El
  // select "Tabla" de la pantalla original es el filtro de la barra.
  'variables-tablas': {
    id: 'variables-tablas',
    titulo: 'Variables de tablas',
    singular: 'variable de tabla',
    ordenInicial: 'idVariable',
    filtros: [
      {
        key: 'idTabla',
        placeholder: 'Todas las tablas',
        options: () => TABLAS_VARIABLES.map((t) => ({ value: t.codigo, label: t.nombre })),
      },
    ],
    columnas: [
      { key: 'idTabla', label: 'Id. tabla' },
      { key: 'idVariable', label: 'Id. variable' },
      { key: 'descripcion', label: 'Descripción' },
      { key: 'tipoVariable', label: 'Tipo de variable' },
      { key: 'indicadorVigencia', label: 'Indicador vigencia', align: 'right' },
      { key: 'observacion', label: 'Observación' },
    ],
    campos: [
      { key: 'idTabla', label: 'Tabla', tipo: 'select', options: opcionesDe(TABLAS_VARIABLES, 'codigo', 'nombre'), requerido: true, clave: true },
      { key: 'idVariable', label: 'Id. variable', tipo: 'texto', requerido: true, clave: true, maxLength: 30 },
      { key: 'descripcion', label: 'Descripción', tipo: 'texto', requerido: true },
      { key: 'tipoVariable', label: 'Tipo de variable', tipo: 'select', options: opciones(['Alfanumerica', 'Numerica', 'Fecha']), requerido: true },
      { key: 'indicadorVigencia', label: 'Indicador de vigencia', tipo: 'check' },
      { key: 'observacion', label: 'Observación', tipo: 'texto' },
    ],
    nuevo: { idTabla: '', idVariable: '', descripcion: '', tipoVariable: 'Alfanumerica', indicadorVigencia: 0, observacion: '' },
    nombreDe: (f) => f.idVariable,
  },

  // Variables globales del sistema (id → dato). Cambiar un dato pide
  // confirmación: lo lee todo el sistema.
  'variables-sistema': {
    id: 'variables-sistema',
    titulo: 'Variables del sistema',
    singular: 'variable',
    ordenInicial: 'idVariable',
    columnas: [
      { key: 'idVariable', label: 'Id. variable' },
      { key: 'descripcion', label: 'Descripción' },
      { key: 'dato', label: 'Dato' },
    ],
    campos: [
      { key: 'idVariable', label: 'Id. variable', tipo: 'texto', requerido: true, clave: true, maxLength: 40 },
      { key: 'descripcion', label: 'Descripción', tipo: 'texto', requerido: true },
      { key: 'dato', label: 'Dato', tipo: 'texto', requerido: true },
    ],
    nuevo: { idVariable: '', descripcion: '', dato: '' },
    nombreDe: (f) => f.idVariable,
    confirmarGuardado: (previo, nuevo) => {
      if (!previo || previo.dato === nuevo.dato) return null;
      return `Vas a cambiar el dato de ${previo.idVariable} de "${previo.dato}" a "${nuevo.dato}". Este valor lo usa todo el sistema.`;
    },
  },

  // Tabla de contadores (consecutivos por prefijo). Compañía, sede y bodega son
  // opcionales: vacíos = contador global. La clave es compañía+sede+bodega+prefijo
  // (no se editan al editar). Bajar un consecutivo pide confirmación, porque
  // puede repetir números ya emitidos.
  'contadores-generales': {
    id: 'contadores-generales',
    titulo: 'Contadores generales del sistema',
    singular: 'contador',
    ordenInicial: 'sede',
    relacionados: ['bodegas'],
    filtros: [
      {
        key: 'sede',
        placeholder: 'Todas las sedes',
        options: (filas) => [...new Set(filas.map((f) => f.sede).filter(Boolean))].sort().map((s) => ({ value: s, label: `Sede ${s}` })),
      },
    ],
    columnas: [
      { key: 'compania', label: 'Compañía' },
      { key: 'sede', label: 'Id. sede' },
      { key: 'bodega', label: 'Bodega' },
      { key: 'prefijo', label: 'Prefijo' },
      { key: 'consecutivo', label: 'Consecutivo', align: 'right' },
      { key: 'serie', label: 'Serie' },
      { key: 'limite', label: 'Límite', align: 'right' },
    ],
    campos: ({ relacionados: rel }) => [
      { key: 'compania', label: 'Compañía', tipo: 'select', options: [SIN_ASIGNAR, { value: '02', label: '02' }], clave: true },
      { key: 'sede', label: 'Sede', tipo: 'select', options: [SIN_ASIGNAR, ...opcionesDe(SEDES_CATALOGO, 'id', 'descripcion')], clave: true },
      { key: 'bodega', label: 'Bodega', tipo: 'select', options: [SIN_ASIGNAR, ...opcionesDe(rel?.bodegas ?? [], 'codigo', 'nombre')], clave: true },
      {
        key: 'prefijo',
        label: 'Prefijo',
        tipo: 'texto',
        requerido: true,
        clave: true,
        maxLength: 10,
        validar: (v) => (v.trim().startsWith('@') && v.trim().length > 1 ? null : 'Debe empezar con @ (ej. @HC)'),
      },
      { key: 'consecutivo', label: 'Consecutivo', tipo: 'numero', requerido: true, entero: true, noNegativo: true },
      { key: 'serie', label: 'Serie', tipo: 'texto', maxLength: 5 },
      { key: 'limite', label: 'Límite (0 = sin límite)', tipo: 'numero', requerido: true, entero: true, noNegativo: true },
    ],
    nuevo: { compania: '02', sede: '', bodega: '', prefijo: '@', consecutivo: 1, serie: '', limite: 0 },
    nombreDe: (f) => `${f.prefijo}${f.sede ? ` (sede ${f.sede})` : ''}`,
    confirmarGuardado: (previo, nuevo) => {
      if (!previo || Number(nuevo.consecutivo) >= Number(previo.consecutivo)) return null;
      return `Vas a bajar el consecutivo de ${previo.prefijo} de ${previo.consecutivo} a ${nuevo.consecutivo}. Los próximos documentos podrían repetir números ya emitidos.`;
    },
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
  {
    id: 'planes',
    label: 'Planes',
    catalogo: null,
    separadorAntes: false,
    // Submenú del sistema anterior, como pestañas horizontales. Por ahora sin pantallas.
    subtabs: [
      { id: 'planes-lista', label: 'Planes', catalogo: 'planes' },
      { id: 'planes-pab', label: 'Planes de Atenc. Básica (PAB)', catalogo: null, pantalla: 'planes-pab' },
    ],
  },
  {
    id: 'servicios',
    label: 'Servicios',
    catalogo: null,
    separadorAntes: false,
    // Submenú del sistema anterior, como pestañas horizontales. Medicamentos y
    // Plantillas tenían a su vez un submenú: por ahora son una pestaña. Sin pantallas.
    subtabs: [
      { id: 'servicios-lista', label: 'Servicios', catalogo: null },
      { id: 'prefijos', label: 'Prefijos', catalogo: null },
      { id: 'agrupaciones-servicios', label: 'Agrupaciones de servicios', catalogo: null },
      { id: 'medicamentos', label: 'Medicamentos', catalogo: null },
      { id: 'jerarquias', label: 'Jerarquías', catalogo: null },
      { id: 'plantillas', label: 'Plantillas', catalogo: null },
      { id: 'equivalencias', label: 'Equivalencias', catalogo: null },
      { id: 'grupos-servicios', label: 'Grupos de servicios', catalogo: null, separadorAntes: true },
    ],
  },
  pestana('tarifas', 'Tarifas'),
  {
    id: 'sedes',
    label: 'Sedes',
    catalogo: null,
    separadorAntes: false,
    // Submenú del sistema anterior, como pestañas horizontales. Sin pantallas.
    subtabs: [
      { id: 'sedes-lista', label: 'Sedes', catalogo: null },
      { id: 'modelos-disponibilidad', label: 'Modelos de disponibilidad', catalogo: null },
      { id: 'regionales', label: 'Regionales', catalogo: null },
    ],
  },
  {
    id: 'terceros',
    label: 'Terceros',
    catalogo: null,
    separadorAntes: false,
    // Submenú del sistema anterior, como pestañas horizontales. Sin pantallas.
    subtabs: [
      { id: 'terceros-lista', label: 'Terceros', catalogo: null },
      { id: 'categorias', label: 'Categorías', catalogo: null },
      { id: 'saldos-contratos', label: 'Saldos de contratos', catalogo: null, separadorAntes: true },
      { id: 'contratacion', label: 'Contratación', catalogo: null },
    ],
  },
  pestana('especialidades-medicas', 'Especialidades médicas'),
  pestana('medicos', 'Médicos'),
  pestana('variables-control', 'Variables de control'),
  pestana('tipos-reclamo', 'Tipos de reclamo'),
  pestana('causales', 'Causales'),
  pestana('tipos-alerta', 'Tipos de alerta'),
  pestana('departamentos-paises', 'Departamentos/Países'),
  pestana('ciudades', 'Ciudades'),
  pestana('programas-especiales', 'Programas especiales'),
  {
    id: 'otros',
    label: 'Otros',
    catalogo: null,
    separadorAntes: true,
    // Submenú del sistema anterior, como pestañas horizontales. Sin pantallas.
    subtabs: [
      { id: 'ocupaciones', label: 'Ocupaciones', catalogo: null },
      { id: 'actividades-economicas', label: 'Actividades económicas', catalogo: null },
    ],
  },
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

// Pestañas de Consulta Externa. Modelo de agenda y Oncología tenían submenú: por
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

// Pestañas de Sistemas. Seguridad y Estaciones tenían submenú: son pestañas con
// segundo nivel (`subtabs`), todavía sin pantallas.
export const SISTEMAS_TABS = [
  { id: 'contadores-generales', label: 'Contadores generales del sistema', catalogo: 'contadores-generales', separadorAntes: false },
  { id: 'variables-sistema', label: 'Variables del sistema', catalogo: 'variables-sistema', separadorAntes: false },
  { id: 'variables-tablas', label: 'Variables de tablas', catalogo: 'variables-tablas', separadorAntes: false },
  { id: 'tabla-generica', label: 'Tabla genérica', catalogo: 'tabla-generica', separadorAntes: false },
  { id: 'noticias', label: 'Noticias', catalogo: 'noticias', separadorAntes: false },
  { id: 'mensajes', label: 'Mensajes', catalogo: 'mensajes', separadorAntes: false },
  {
    id: 'seguridad',
    label: 'Seguridad',
    catalogo: null,
    separadorAntes: false,
    // Submenú del sistema anterior, como pestañas horizontales; los grupos del
    // menú original se marcan con `separadorAntes`. Por ahora sin pantallas.
    subtabs: [
      { id: 'solicitudes-acceso', label: 'Solicitudes de acceso', catalogo: 'solicitudes-acceso' },
      { id: 'grupos', label: 'Grupos', catalogo: 'grupos-usuarios' },
      { id: 'usuarios', label: 'Usuarios', catalogo: 'usuarios' },
      { id: 'procedimientos-controles', label: 'Procedimientos y controles', catalogo: 'procedimientos' },
      { id: 'seguridad-tabla', label: 'Seguridad por tabla', catalogo: 'tipos-seguridad', separadorAntes: true },
      { id: 'log-seguridad', label: 'Log de seguridad', catalogo: null, pantalla: 'log-seguridad' },
      { id: 'migrar-seguridad', label: 'Migrar seguridad', catalogo: null, pantalla: 'migrar-seguridad', separadorAntes: true },
      { id: 'gentxt', label: 'Gentxt', catalogo: null, pantalla: 'gentxt' },
    ],
  },
  {
    id: 'estaciones',
    label: 'Estaciones',
    catalogo: null,
    separadorAntes: false,
    // Submenú del sistema anterior, como pestañas horizontales. Por ahora sin pantallas.
    subtabs: [
      { id: 'impresoras', label: 'Impresoras', catalogo: 'impresoras' },
      { id: 'asignacion-impresoras', label: 'Asignación de impresoras', catalogo: 'asignacion-impresoras' },
      { id: 'ubicaciones-fisicas', label: 'Ubicaciones físicas', catalogo: 'ubicaciones-fisicas' },
    ],
  },
  // No es un catálogo: pantalla propia (`pantalla`, ver ConfigSeccionContenido).
  { id: 'validar-estructuras', label: 'Validar estructuras', catalogo: null, pantalla: 'validar-estructuras', separadorAntes: false },
  { id: 'reportes-ag', label: 'Reportes AG', catalogo: 'reportes-ag', separadorAntes: false },
  // No es un catálogo: pantalla propia (`pantalla`, ver ConfigSeccionContenido).
  { id: 'correcciones-estados', label: 'Correcciones y estados', catalogo: null, pantalla: 'correcciones-estados', separadorAntes: true },
  { id: 'defaults', label: 'Defaults', catalogo: 'defaults', separadorAntes: true },
  // Ficha única, no un catálogo: pantalla propia (`pantalla`).
  { id: 'datos-propietario', label: 'Datos propietario', catalogo: null, pantalla: 'datos-propietario', separadorAntes: false },
  { id: 'objetos-sistema', label: 'Objetos del sistema', catalogo: 'objetos-sistema', separadorAntes: false },
  // Ficha única, no un catálogo: pantalla propia (`pantalla`).
  { id: 'registro-licencia', label: 'Registro licencia', catalogo: null, pantalla: 'registro-licencia', separadorAntes: true },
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
  { id: 'tipos-bodega', label: 'Tipos de bodega', catalogo: 'tipos-bodega', separadorAntes: false },
  { id: 'bodegas', label: 'Bodegas', catalogo: 'bodegas', separadorAntes: false },
  { id: 'tipos-movimiento', label: 'Tipos de movimiento', catalogo: 'tipos-movimiento', separadorAntes: false },
  { id: 'tipos-articulo', label: 'Tipos de artículo', catalogo: 'tipos-articulo', separadorAntes: false },
  { id: 'clases', label: 'Clases', catalogo: 'clases', separadorAntes: true },
  { id: 'subclases', label: 'Subclases', catalogo: 'subclases', separadorAntes: false },
  { id: 'grupos', label: 'Grupos', catalogo: 'grupos', separadorAntes: false },
  { id: 'formas-farmaceuticas', label: 'Formas farmacéuticas', catalogo: 'formas-farmaceuticas', separadorAntes: false },
  { id: 'concentracion', label: 'Concentración', catalogo: 'concentracion', separadorAntes: false },
  { id: 'principios-activos', label: 'Principios activos', catalogo: 'principios-activos', separadorAntes: false },
  { id: 'unidades-medida', label: 'Unidades de medida', catalogo: 'unidades-medida', separadorAntes: false },
  {
    id: 'genericos',
    label: 'Genéricos',
    catalogo: null,
    separadorAntes: true,
    // Segundo nivel (submenú del sistema anterior), como pestañas horizontales.
    subtabs: [
      { id: 'tipos-generico', label: 'Tipos de genéricos', catalogo: 'tipos-generico' },
      { id: 'lista-genericos', label: 'Genéricos', catalogo: 'genericos' },
    ],
  },
  { id: 'articulos', label: 'Artículos', catalogo: 'articulos', separadorAntes: false },
  pestana('articulos-bodega', 'Artículos por bodega', true),
  pestana('conceptos-otros-gastos', 'Conceptos de otros gastos/costos', true),
];

// Pestañas de Contable, en el orden del menú original. `catalogo: null` =
// todavía sin pantalla. `subtabs`: la pestaña tiene un segundo nivel, que se
// muestra como pestañas horizontales dentro de su contenido (Generales: son
// pocas). Por ahora solo las pestañas de ese segundo nivel.
export const CONTABLE_TABS = [
  { id: 'tipos-tercero', label: 'Tipos de terceros', catalogo: 'tipos-tercero' },
  { id: 'periodos', label: 'Períodos contables', catalogo: 'periodos' },
  {
    id: 'generales',
    label: 'Generales',
    catalogo: null,
    subtabs: [
      { id: 'monedas', label: 'Monedas', catalogo: 'monedas' },
      { id: 'impuestos', label: 'Impuestos', catalogo: 'impuestos' },
      { id: 'tipos-servicios', label: 'Tipos de servicios', catalogo: 'tipos-servicios' },
      { id: 'dependencias', label: 'Dependencias', catalogo: 'dependencias' },
    ],
  },
  { id: 'centros-costo', label: 'Centros de costo', catalogo: 'centros-costo' },
  { id: 'areas-funcionales', label: 'Áreas funcionales', catalogo: 'areas-funcionales' },
];

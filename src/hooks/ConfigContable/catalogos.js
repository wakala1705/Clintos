// Definición declarativa de cada catálogo de Configuración → Contable: título,
// columnas de la tabla y campos del formulario. La UI (ConfigCatalogo) no sabe
// nada de contabilidad: todo lo propio de cada catálogo vive acá.
//
// columna: { key, label, grupo?, align?, render?(fila) }
//   `grupo` arma el encabezado de 2 niveles (Períodos).
// campo:   { key, label, tipo: 'texto'|'select'|'fecha'|'check', options?,
//            requerido?, clave?, maxLength? }   `clave`: no se edita al editar.
import {
  AREAS_FUNCIONALES_SEED, CENTROS_COSTO_SEED, CIUDADES, GRUPOS_AREA, REGIMENES,
} from './mockConfigContable';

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

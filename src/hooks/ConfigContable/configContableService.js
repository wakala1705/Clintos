// Única puerta de la UI a los catálogos de Configuración → Contable. Todo
// async y con un store en memoria que se reemplaza (nunca se muta), igual que
// agendaCirujanosService: para conectar la API real basta reimplementar este
// archivo.
import {
  AREAS_FUNCIONALES_SEED, ARTICULOS_SEED, ASIGNACION_IMPRESORAS_SEED, BODEGAS_SEED, CENTROS_COSTO_SEED, CLASES_SEED, CONCENTRACIONES_SEED, CONTADORES_SEED, DEFAULTS_SEED, DEPENDENCIAS_SEED, FORMAS_FARMACEUTICAS_SEED, GENERICOS_SEED, GRUPOS_SEED, GRUPOS_USUARIOS_SEED, IMPRESORAS_SEED, IMPUESTOS_SEED, MENSAJES_SEED, MONEDAS_SEED, NOTICIAS_SEED, OBJETOS_SISTEMA_SEED, PAB_SEED, PERIODOS_SEED, PLANES_SEED, PRINCIPIOS_ACTIVOS_SEED, PROCEDIMIENTOS_SEED, REPORTES_AG_SEED, SOLICITUDES_ACCESO_SEED, SUBCLASES_SEED, TABLA_GENERICA_SEED, TIPOS_ARTICULO_SEED, TIPOS_BODEGA_SEED, TIPOS_GENERICO_SEED, TIPOS_MOVIMIENTO_SEED, TIPOS_SEGURIDAD_SEED, TIPOS_SERVICIO_SEED, TIPOS_TERCERO_SEED, UBICACIONES_FISICAS_SEED, UNIDADES_MEDIDA_SEED, USUARIOS_SEED, VARIABLES_SISTEMA_SEED, VARIABLES_TABLAS_SEED,
} from './mockConfigContable';

// `clave`: campos que identifican la fila (únicos entre sí).
function crearStore(seed, clave) {
  let filas = seed;
  const idDe = (fila) => clave.map((k) => String(fila[k])).join('|');

  return {
    listar: async () => filas,
    crear: async (fila) => {
      if (filas.some((f) => idDe(f) === idDe(fila))) {
        throw new Error('Ya existe un registro con esa clave.');
      }
      filas = [...filas, fila];
      return fila;
    },
    actualizar: async (original, fila) => {
      filas = filas.map((f) => (idDe(f) === idDe(original) ? fila : f));
      return fila;
    },
    borrar: async (fila) => {
      filas = filas.filter((f) => idDe(f) !== idDe(fila));
    },
    idDe,
  };
}

const STORES = {
  'tipos-tercero': crearStore(TIPOS_TERCERO_SEED, ['tipo']),
  periodos: crearStore(PERIODOS_SEED, ['anio', 'mes']),
  monedas: crearStore(MONEDAS_SEED, ['codigo']),
  planes: crearStore(PLANES_SEED, ['idPlan']),
  pab: crearStore(PAB_SEED, ['idPab']),
  impuestos: crearStore(IMPUESTOS_SEED, ['codigo']),
  'tipos-servicios': crearStore(TIPOS_SERVICIO_SEED, ['codigo']),
  dependencias: crearStore(DEPENDENCIAS_SEED, ['codigo']),
  'tipos-bodega': crearStore(TIPOS_BODEGA_SEED, ['tipo']),
  bodegas: crearStore(BODEGAS_SEED, ['codigo']),
  'tipos-movimiento': crearStore(TIPOS_MOVIMIENTO_SEED, ['codigo']),
  'tipos-articulo': crearStore(TIPOS_ARTICULO_SEED, ['tipo']),
  clases: crearStore(CLASES_SEED, ['idClase']),
  subclases: crearStore(SUBCLASES_SEED, ['idSubclase']),
  grupos: crearStore(GRUPOS_SEED, ['idClase', 'idSubclase', 'idGrupo']),
  'formas-farmaceuticas': crearStore(FORMAS_FARMACEUTICAS_SEED, ['idForma']),
  concentracion: crearStore(CONCENTRACIONES_SEED, ['idConcentracion']),
  'principios-activos': crearStore(PRINCIPIOS_ACTIVOS_SEED, ['idPrincipio']),
  'unidades-medida': crearStore(UNIDADES_MEDIDA_SEED, ['unidad']),
  'tipos-generico': crearStore(TIPOS_GENERICO_SEED, ['tipo']),
  genericos: crearStore(GENERICOS_SEED, ['idGenerico']),
  articulos: crearStore(ARTICULOS_SEED, ['idArticulo']),
  'centros-costo': crearStore(CENTROS_COSTO_SEED, ['codigo']),
  'areas-funcionales': crearStore(AREAS_FUNCIONALES_SEED, ['id']),
  'asignacion-impresoras': crearStore(ASIGNACION_IMPRESORAS_SEED, ['idProcedimiento', 'idImpresora']),
  'ubicaciones-fisicas': crearStore(UBICACIONES_FISICAS_SEED, ['compania', 'nombreComputador']),
  impresoras: crearStore(IMPRESORAS_SEED, ['idImpresora']),
  'tipos-seguridad': crearStore(TIPOS_SEGURIDAD_SEED, ['tipo']),
  procedimientos: crearStore(PROCEDIMIENTOS_SEED, ['idProcedimiento']),
  usuarios: crearStore(USUARIOS_SEED, ['compania', 'usuario']),
  'grupos-usuarios': crearStore(GRUPOS_USUARIOS_SEED, ['grupo']),
  'solicitudes-acceso': crearStore(SOLICITUDES_ACCESO_SEED, ['procedimiento', 'control', 'grupo', 'usuario']),
  'objetos-sistema': crearStore(OBJETOS_SISTEMA_SEED, ['objeto']),
  defaults: crearStore(DEFAULTS_SEED, ['tabla', 'campo']),
  'reportes-ag': crearStore(REPORTES_AG_SEED, ['idModulo', 'secuencia', 'idReporte']),
  mensajes: crearStore(MENSAJES_SEED, ['idMensaje']),
  noticias: crearStore(NOTICIAS_SEED, ['idNoticia']),
  'tabla-generica': crearStore(TABLA_GENERICA_SEED, ['tabla', 'campo', 'codigo']),
  'variables-tablas': crearStore(VARIABLES_TABLAS_SEED, ['idTabla', 'idVariable']),
  'variables-sistema': crearStore(VARIABLES_SISTEMA_SEED, ['idVariable']),
  'contadores-generales': crearStore(CONTADORES_SEED, ['compania', 'sede', 'bodega', 'prefijo']),
};

export const configContableService = {
  listar: (catalogo) => STORES[catalogo].listar(),
  crear: (catalogo, fila) => STORES[catalogo].crear(fila),
  actualizar: (catalogo, original, fila) => STORES[catalogo].actualizar(original, fila),
  borrar: (catalogo, fila) => STORES[catalogo].borrar(fila),
  idDe: (catalogo, fila) => STORES[catalogo].idDe(fila),
};

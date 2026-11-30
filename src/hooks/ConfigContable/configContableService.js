// Única puerta de la UI a los catálogos de Configuración → Contable. Todo
// async y con un store en memoria que se reemplaza (nunca se muta), igual que
// agendaCirujanosService: para conectar la API real basta reimplementar este
// archivo.
import {
  AREAS_FUNCIONALES_SEED, CENTROS_COSTO_SEED, PERIODOS_SEED, TIPOS_TERCERO_SEED,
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
  'centros-costo': crearStore(CENTROS_COSTO_SEED, ['codigo']),
  'areas-funcionales': crearStore(AREAS_FUNCIONALES_SEED, ['id']),
};

export const configContableService = {
  listar: (catalogo) => STORES[catalogo].listar(),
  crear: (catalogo, fila) => STORES[catalogo].crear(fila),
  actualizar: (catalogo, original, fila) => STORES[catalogo].actualizar(original, fila),
  borrar: (catalogo, fila) => STORES[catalogo].borrar(fila),
  idDe: (catalogo, fila) => STORES[catalogo].idDe(fila),
};

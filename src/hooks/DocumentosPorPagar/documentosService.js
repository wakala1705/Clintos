// Creación del encabezado de un documento por pagar: la "llamada al servidor". Hoy arma el
// borrador en memoria tras una demora simulada; con backend pasa a ser un POST que devuelve el
// documento creado (con el número que asigna el servidor) y la pantalla no cambia. Un error se
// lanza y lo muestra el formulario.
import { simularLatencia } from '../SimularLatencia/simularLatencia.js';
import { construirImportados } from './importar.js';
import { construirDocumento, siguienteNumero } from './nuevoDocumento.js';

/**
 * @param {object} form encabezado ya validado
 * @param {object[]} documentos los existentes (para el siguiente número, que con backend asigna el servidor)
 */
export const crearDocumento = (form, documentos) => simularLatencia(
  () => construirDocumento(form, siguienteNumero(documentos)),
);

/**
 * Importación: crea como borradores las facturas "nuevo" de la vista previa. Con backend pasa a
 * ser un POST con el lote, que devuelve los documentos creados (con sus números).
 * @param {object[]} documentos los de `analizarImportacion` (solo entran los 'nuevo')
 * @param {object[]} existentes los del catálogo (para los números, que con backend asigna el servidor)
 */
export const importarDocumentos = (documentos, existentes) => simularLatencia(
  () => construirImportados(documentos, existentes),
);

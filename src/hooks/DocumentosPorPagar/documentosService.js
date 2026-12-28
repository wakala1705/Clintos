// Creación del encabezado de un documento por pagar: la "llamada al servidor". Hoy arma el
// borrador en memoria tras una demora simulada; con backend pasa a ser un POST que devuelve el
// documento creado (con el número que asigna el servidor) y la pantalla no cambia. Un error se
// lanza y lo muestra el formulario.
import { simularLatencia } from '../SimularLatencia/simularLatencia.js';
import { construirImportados } from './importar.js';
import { construirDocumento, registrarTercerosNuevos, siguienteNumero } from './nuevoDocumento.js';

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
 * @param {object[]} documentos los de `analizarImportacion`/`analizarDian` (solo entran los 'nuevo')
 * @param {object[]} existentes todas las facturas (para los números, que con backend asigna el servidor)
 * @param {Array<{ id: string, razonSocial: string }>} [terceros] terceros a crear antes (reporte DIAN)
 * @returns {Promise<{ documentos: object[], tercerosCreados: number }>}
 */
export const importarDocumentos = (documentos, existentes, terceros = []) => simularLatencia(() => {
  const tercerosCreados = registrarTercerosNuevos(terceros);
  return { documentos: construirImportados(documentos, existentes), tercerosCreados };
});

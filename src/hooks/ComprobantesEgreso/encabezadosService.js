// Creación del encabezado de un comprobante de egreso o de un anticipo: la "llamada al
// servidor" de cada pantalla. Hoy arma el registro en memoria tras una demora simulada; con
// backend, cada función pasa a ser un POST que devuelve el registro creado (con el número que
// asigna el servidor) y las pantallas no cambian. Un error se lanza y lo muestra el formulario.
import { simularLatencia } from '../SimularLatencia/simularLatencia.js';
import { construirComprobante, siguienteNumero } from './nuevoComprobante.js';
import { construirAnticipo, siguienteNumeroAnticipo } from './anticipos.js';

/**
 * @param {object} form encabezado ya validado
 * @param {object[]} comprobantes los existentes (para el siguiente número, que con backend asigna el servidor)
 */
export const crearComprobante = (form, comprobantes) => simularLatencia(
  () => construirComprobante(form, siguienteNumero(comprobantes)),
);

/**
 * @param {object} form encabezado ya validado
 * @param {object[]} registros registros de anticipos existentes
 */
export const crearAnticipo = (form, registros) => simularLatencia(
  () => construirAnticipo(form, siguienteNumeroAnticipo(registros)),
);

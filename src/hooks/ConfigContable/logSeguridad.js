// Lógica pura del Log de seguridad (Configuración → Sistemas → Seguridad): filtra
// las entradas del log y arma el detalle de una transacción. Sin React ni
// `new Date()`.

/**
 * @typedef {Object} EntradaLog
 * @property {string} idTransaccion
 * @property {number} item
 * @property {string} fecha  ISO local 'YYYY-MM-DDTHH:mm'
 * @property {string} campo
 * @property {string} tabla
 * @property {string} operacion
 * @property {string} usuario
 * @property {string} nombreUsuario
 * @property {string} valorAnterior
 * @property {string} valorNuevo
 */

const norm = (s) => String(s ?? '').trim().toLowerCase();

/**
 * Filtros de "Buscar datos": tabla, usuario y campo contienen el texto (sin
 * distinguir mayúsculas); la fecha inicial deja las entradas de ese día en
 * adelante. Un filtro vacío no filtra.
 * @param {EntradaLog[]} entradas
 * @param {{tabla?: string, usuario?: string, campo?: string, fechaInicial?: string}} filtros
 * @returns {EntradaLog[]}
 */
export function filtrarLog(entradas, { tabla = '', usuario = '', campo = '', fechaInicial = '' } = {}) {
  const t = norm(tabla);
  const u = norm(usuario);
  const c = norm(campo);
  return entradas.filter((e) => (
    (!t || norm(e.tabla).includes(t))
    && (!u || norm(e.usuario).includes(u) || norm(e.nombreUsuario).includes(u))
    && (!c || norm(e.campo).includes(c))
    && (!fechaInicial || e.fecha.slice(0, 10) >= fechaInicial)
  ));
}

/**
 * Entradas de una misma transacción, por número de ítem.
 * @param {EntradaLog[]} entradas
 * @param {string | null | undefined} idTransaccion
 * @returns {EntradaLog[]}
 */
export function detalleDeTransaccion(entradas, idTransaccion) {
  if (!idTransaccion) return [];
  return entradas.filter((e) => e.idTransaccion === idTransaccion).sort((a, b) => a.item - b.item);
}

/** Clave única de una entrada (transacción + ítem). */
export const claveEntrada = (e) => `${e.idTransaccion}-${e.item}`;

// @ts-check
// Catálogo "Elegir apertura de caja" del campo Id. transacción del comprobante de egreso.
// Lógica pura (sin React ni Date), probada en __tests__/aperturasCaja.test.mjs.

/**
 * @typedef {object} AperturaCaja
 * @property {string} apertura      consecutivo de la apertura
 * @property {string} idSede
 * @property {string} cCosto
 * @property {string} caja
 * @property {string} turno
 * @property {string} cajero
 * @property {string} idCuenta
 * @property {string} fecha         'YYYY-MM-DD'
 * @property {string} hora          'HH:mm'
 */

/** Prefijo de transacción que corresponde a una apertura de caja. */
export const PREFIJO_APERTURA = 'ACJ';

// Caja → cajero y cuenta (cada caja la atiende siempre el mismo cajero en el mock).
const CAJAS = {
  CJ03: { cajero: 'CUR', idCuenta: '006' },
  CJ04: { cajero: 'CPA', idCuenta: '005' },
  CJ08: { cajero: 'CCE2', idCuenta: '011' },
};

/** @type {Array<[string, keyof typeof CAJAS, string, string]>} consecutivo, caja, fecha, hora */
const FILAS = [
  ['100011214', 'CJ03', '2025-02-08', '06:58'],
  ['100011213', 'CJ03', '2025-02-08', '06:41'],
  ['100011212', 'CJ08', '2025-02-08', '06:35'],
  ['100011211', 'CJ04', '2025-02-08', '06:30'],
  ['100011210', 'CJ04', '2025-02-07', '13:02'],
  ['100011209', 'CJ08', '2025-02-07', '06:44'],
  ['100011208', 'CJ03', '2025-02-07', '06:39'],
  ['100011207', 'CJ04', '2025-02-06', '06:33'],
  ['100011206', 'CJ08', '2025-02-06', '06:47'],
  ['100011205', 'CJ03', '2025-02-05', '06:52'],
  ['100011204', 'CJ04', '2025-02-05', '06:31'],
  ['100011203', 'CJ08', '2025-02-05', '06:40'],
  ['100011202', 'CJ03', '2025-02-04', '06:55'],
  ['100011201', 'CJ04', '2025-02-04', '06:29'],
];

/** @type {AperturaCaja[]} más reciente primero */
export const APERTURAS_CAJA = FILAS.map(([apertura, caja, fecha, hora]) => ({
  apertura, idSede: '01', cCosto: '01', caja, turno: '000', ...CAJAS[caja], fecha, hora,
}));

/**
 * Filtra por fecha exacta y por apertura/caja/cajero (contiene, sin distinguir mayúsculas).
 * Un filtro vacío no filtra.
 * @param {AperturaCaja[]} aperturas
 * @param {{ fecha?: string, apertura?: string, caja?: string, cajero?: string }} f
 */
export function filtrarAperturas(aperturas, f) {
  const norm = (/** @type {string | undefined} */ s) => (s ?? '').trim().toLowerCase();
  const apertura = norm(f.apertura);
  const caja = norm(f.caja);
  const cajero = norm(f.cajero);
  return aperturas.filter((a) => (!f.fecha || a.fecha === f.fecha)
    && (!apertura || a.apertura.toLowerCase().includes(apertura))
    && (!caja || a.caja.toLowerCase().includes(caja))
    && (!cajero || a.cajero.toLowerCase().includes(cajero)));
}

const MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];

/**
 * Fecha y hora de la apertura en el formato del proyecto: "08.FEB.2025 - 06:58".
 * @param {AperturaCaja} a
 */
export function fechaHoraApertura(a) {
  const [y, m, d] = a.fecha.split('-');
  return `${d}.${MESES[Number(m) - 1]}.${y} - ${a.hora}`;
}

/**
 * Id. de transacción que deja la apertura en el formulario: prefijo ACJ + consecutivo a 10 dígitos
 * (100011214 → ACJ 0100011214, como el legacy).
 * @param {AperturaCaja} a
 */
export function transaccionDeApertura(a) {
  return { prefijoTrans: PREFIJO_APERTURA, idTrans: a.apertura.padStart(10, '0') };
}

/**
 * Texto del campo Id. transacción: "ACJ - 0100011214". Si falta una de las dos partes
 * (comprobantes guardados antes), muestra solo la que haya; sin ninguna, ''.
 * @param {{ prefijoTrans?: string, idTrans?: string }} f
 */
export function etiquetaTransaccion(f) {
  return [f.prefijoTrans, f.idTrans].map((s) => (s ?? '').trim()).filter(Boolean).join(' - ');
}

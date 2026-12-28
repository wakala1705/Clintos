// Conexión entre facturas por pagar y comprobantes de egreso — lógica pura, probada en
// __tests__/pagosFacturas.test.mjs. Los pagos de una factura se DERIVAN de los comprobantes
// contabilizados que la incluyen; nunca se escriben en ella, así no se descuadran ni se cuentan
// dos veces. Solo el valor pago baja el saldo: el ajuste no, hasta que contabilidad valide la fórmula.
import { redondear } from '../DocumentosPorPagar/calculos.js';
import { estadoPago } from '../DocumentosPorPagar/estadoPago.js';
import { formatMoneda } from '../DocumentosPorPagar/formato.js';

// Un comprobante paga facturas (`docsPorPagar`) y liquidaciones; cada lista nombra sus campos distinto.
const CAMPOS = { docsPorPagar: { numero: 'doc', pago: 'pago' }, liquidaciones: { numero: 'liquidacion', pago: 'valorPago' } };
const filasDe = (comprobante, numero, lista) => (comprobante[lista] ?? []).filter((f) => f[CAMPOS[lista].numero] === numero);
const pagoA = (comprobante, numero, lista) => redondear(
  filasDe(comprobante, numero, lista).reduce((s, f) => s + (Number(f[CAMPOS[lista].pago]) || 0), 0),
);

/** Pagos de una factura: uno por comprobante contabilizado, con la forma que muestra PagosTable. */
export function pagosDeFactura(numero, comprobantes, lista = 'docsPorPagar') {
  return comprobantes
    .filter((c) => c.estado === 'contabilizado' && filasDe(c, numero, lista).length > 0)
    .map((c) => ({
      numero: c.numero,
      noCheque: c.noCheque ? String(c.noCheque) : '—',
      idCuenta: c.ctaDesembolso,
      elec: c.pagoElectronico,
      fecha: c.fechaPago || c.fecha,
      total: pagoA(c, numero, lista),
      derivado: true,
    }));
}

/**
 * Facturas con sus pagos: los que ya traían (datos de ejemplo) más los derivados. Una factura sin
 * pagos derivados conserva su referencia. `lista` = 'liquidaciones' para las liquidaciones.
 */
export function conPagos(facturas, comprobantes, lista = 'docsPorPagar') {
  return facturas.map((d) => {
    const propios = d.comprobantes ?? [];
    const nuevos = pagosDeFactura(d.numero, comprobantes, lista).filter((p) => !propios.some((x) => x.numero === p.numero));
    return nuevos.length ? { ...d, comprobantes: [...propios, ...nuevos] } : d;
  });
}

/** Factura lista para guardar: sin los pagos que agregó `conPagos`. */
export function sinPagosDerivados(factura) {
  const propios = (factura.comprobantes ?? []).filter((p) => !p.derivado);
  return propios.length === (factura.comprobantes ?? []).length ? factura : { ...factura, comprobantes: propios };
}

/**
 * Por qué no se puede contabilizar un comprobante según sus facturas ([] = se puede). Se revisa al
 * contabilizar porque, desde que se agregó, la factura pudo pagarse con otro comprobante o anularse.
 * `facturas`: con sus pagos (`conPagos`). Una que no está en la lista se ignora: varios
 * comprobantes de ejemplo citan facturas que no existen en el catálogo.
 * Las liquidaciones (`liquidaciones`, también con sus pagos) solo pueden fallar por el saldo.
 * @returns {{ numero: string, motivo: string, liquidacion?: boolean }[]}
 */
export function problemasDePago(comprobante, facturas, liquidaciones = []) {
  const numeros = [...new Set(comprobante.docsPorPagar.map((f) => f.doc))];
  const deFacturas = numeros.flatMap((numero) => {
    const factura = facturas.find((d) => d.numero === numero);
    if (!factura) return [];
    if (factura.estado === 'borrador') return [{ numero, motivo: 'Está en borrador: contabilízala primero.' }];
    if (factura.estado === 'anulado') return [{ numero, motivo: 'Está anulada.' }];
    return superaSaldo(comprobante, factura, 'docsPorPagar');
  });
  const usadas = new Set((comprobante.liquidaciones ?? []).map((f) => f.liquidacion));
  const deLiquidaciones = liquidaciones.filter((l) => usadas.has(l.numero))
    .flatMap((l) => superaSaldo(comprobante, l, 'liquidaciones').map((p) => ({ ...p, liquidacion: true })));
  return [...deLiquidaciones, ...deFacturas];
}

function superaSaldo(comprobante, documento, lista) {
  const { numero } = documento;
  const pago = pagoA(comprobante, numero, lista);
  const { saldo } = estadoPago(documento);
  return pago > saldo ? [{ numero, motivo: `El pago (${formatMoneda(pago)}) supera el saldo (${formatMoneda(saldo)}).` }] : [];
}

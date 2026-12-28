// Conexión entre facturas por pagar y comprobantes de egreso — lógica pura, probada en
// __tests__/pagosFacturas.test.mjs. Los pagos de una factura se DERIVAN de los comprobantes
// contabilizados que la incluyen; nunca se escriben en ella, así no se descuadran ni se cuentan
// dos veces. Solo el valor pago baja el saldo: el ajuste no, hasta que contabilidad valide la fórmula.
import { redondear } from '../DocumentosPorPagar/calculos.js';
import { estadoPago } from '../DocumentosPorPagar/estadoPago.js';
import { formatMoneda } from '../DocumentosPorPagar/formato.js';

const pagoA = (comprobante, numero) => redondear(
  comprobante.docsPorPagar.filter((f) => f.doc === numero).reduce((s, f) => s + (Number(f.pago) || 0), 0),
);

/** Pagos de una factura: uno por comprobante contabilizado, con la forma que muestra PagosTable. */
export function pagosDeFactura(numero, comprobantes) {
  return comprobantes
    .filter((c) => c.estado === 'contabilizado' && c.docsPorPagar.some((f) => f.doc === numero))
    .map((c) => ({
      numero: c.numero,
      noCheque: c.noCheque ? String(c.noCheque) : '—',
      idCuenta: c.ctaDesembolso,
      elec: c.pagoElectronico,
      fecha: c.fechaPago || c.fecha,
      total: pagoA(c, numero),
      derivado: true,
    }));
}

/**
 * Facturas con sus pagos: los que ya traían (datos de ejemplo) más los derivados. Una factura sin
 * pagos derivados conserva su referencia.
 */
export function conPagos(facturas, comprobantes) {
  return facturas.map((d) => {
    const propios = d.comprobantes ?? [];
    const nuevos = pagosDeFactura(d.numero, comprobantes).filter((p) => !propios.some((x) => x.numero === p.numero));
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
 * @returns {{ numero: string, motivo: string }[]}
 */
export function problemasDePago(comprobante, facturas) {
  const numeros = [...new Set(comprobante.docsPorPagar.map((f) => f.doc))];
  return numeros.flatMap((numero) => {
    const factura = facturas.find((d) => d.numero === numero);
    if (!factura) return [];
    if (factura.estado === 'borrador') return [{ numero, motivo: 'Está en borrador: contabilízala primero.' }];
    if (factura.estado === 'anulado') return [{ numero, motivo: 'Está anulada.' }];
    const pago = pagoA(comprobante, numero);
    const { saldo } = estadoPago(factura);
    if (pago > saldo) return [{ numero, motivo: `El pago (${formatMoneda(pago)}) supera el saldo (${formatMoneda(saldo)}).` }];
    return [];
  });
}

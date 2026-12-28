// Lo que muestra el detalle de un comprobante de egreso (banda de datos y grilla "Liquidaciones /
// Doc. por pagar") — lógica pura (sin React ni Date), probada en __tests__/detalleComprobante.test.mjs.
import { calcularItem, redondear } from '../DocumentosPorPagar/calculos.js';
import { estadoPago } from '../DocumentosPorPagar/estadoPago.js';
import { resumenValores } from '../DocumentosPorPagar/itemDocumento.js';
import { etiquetaTransaccion } from './aperturasCaja.js';
import { tieneCheque } from './columnas.js';
import { cuentaDeTercero, etiquetaCuentaTercero } from './cuentasTerceros.js';
import { admiteCambios } from './estados.js';
import { datosCuenta, tipoOperacionDe, usaCheque, usaDestino } from './nuevoComprobante.js';

/**
 * De dónde sale el dinero, cómo y a dónde va. El cheque, la cuenta destino y la apertura solo
 * aparecen si aplican; `falta` marca un dato que el tipo de operación exige y el comprobante no
 * trae (los de ejemplo no guardan la cuenta destino).
 * @returns {{ label: string, valor: string, falta?: boolean }[]}
 */
export function datosPago(c) {
  const tipo = tipoOperacionDe(c);
  const { nombre } = datosCuenta(c.ctaDesembolso);
  const destino = cuentaDeTercero(c.idTercero, c.cntDestino);
  const apertura = c.apertura || etiquetaTransaccion(c);
  const conCheque = tieneCheque(c.noCheque);
  return [
    { label: 'Cuenta de desembolso', valor: [c.ctaDesembolso, nombre].filter(Boolean).join(' · ') || '—' },
    { label: 'Tipo de operación', valor: tipo || '—' },
    (conCheque || usaCheque(tipo)) && {
      label: 'Cheque',
      valor: conCheque ? `${c.noCheque}${c.chePostf === 1 ? ' · postfechado' : ''}` : 'Sin registrar',
      falta: !conCheque,
    },
    usaDestino(tipo) && {
      label: 'Cuenta destino',
      valor: destino ? etiquetaCuentaTercero(destino) : 'Sin registrar',
      falta: !destino,
    },
    apertura && { label: 'Apertura de caja', valor: apertura },
  ].filter(Boolean);
}

/** Lo que queda por pagar tras este pago (negativo = el pago supera el saldo). El ajuste no lo baja. */
const quedaDe = (saldo, pago) => redondear(saldo - pago);

/**
 * Ítems de un documento por pagar (la fila desplegada). Salen de la factura; si no está en el
 * catálogo (comprobantes de ejemplo), del detalle que guardó el comprobante, que solo trae el valor.
 * @returns {{ item: number, gasto: string, codGasto: string, detalle: string, cCosto?: string, neto?: number, iva?: number, deducciones?: number, total: number }[]}
 */
export function itemsDeDocumento(comprobante, numero, factura) {
  if (factura) {
    return factura.items.map((it) => {
      const v = calcularItem(it);
      return {
        item: it.item, gasto: it.gasto, codGasto: it.codGasto, detalle: it.detalle, cCosto: it.cCosto,
        neto: v.neto, iva: v.iva, deducciones: resumenValores(v).deducciones, total: v.total,
      };
    });
  }
  return comprobante.detalleDocs.filter((d) => d.doc === numero)
    .map((d) => ({ item: d.item, gasto: d.gasto, codGasto: d.codGasto, detalle: d.detalle, total: d.valor }));
}

/**
 * Liquidaciones (LQ) y documentos por pagar (DP) en filas con la misma forma, numeradas seguidas.
 * De la factura salen el documento del proveedor, el concepto y el vencimiento. En un borrador el
 * saldo es el vigente (el mismo que se revisa al contabilizar); en uno contabilizado, el que tenía
 * antes de este pago, porque la factura ya lo descontó.
 * @param {object[]} facturas  facturas y liquidaciones con sus pagos (`useFacturasConPagos`, `useLiquidacionesConPagos`)
 */
export function filasLiquidacionesYDocs(c, facturas = []) {
  const borrador = admiteCambios(c);
  const lq = c.liquidaciones.map((l) => {
    const liq = facturas.find((f) => f.numero === l.liquidacion) ?? null;
    const saldo = borrador && liq ? estadoPago(liq).saldo : l.saldo;
    return {
      tipo: 'LQ', origen: 'liquidaciones', itemOrigen: l.item, documento: l.liquidacion, factura: liq,
      docProveedor: liq ? `${liq.tipoDoc} N° ${liq.noDocumento}` : '',
      items: [], vence: liq?.vence ?? '', tercero: l.tercero, concepto: l.concepto, referencia: l.referencia,
      saldo, pago: l.valorPago, queda: quedaDe(saldo, l.valorPago), idAjuste: l.idAjuste, ajuste: l.valorAjuste,
    };
  });
  const dp = c.docsPorPagar.map((d) => {
    const factura = facturas.find((f) => f.numero === d.doc) ?? null;
    const saldo = borrador && factura ? estadoPago(factura).saldo : d.saldo;
    return {
      tipo: 'DP', origen: 'docsPorPagar', itemOrigen: d.item, documento: d.doc, factura,
      docProveedor: factura ? `${factura.tipoDoc} N° ${factura.noDocumento}` : '',
      items: itemsDeDocumento(c, d.doc, factura),
      vence: factura?.vence ?? '', tercero: d.tercero, concepto: factura?.concepto ?? '', referencia: d.referencia,
      saldo, pago: d.pago, queda: quedaDe(saldo, d.pago), idAjuste: d.idAjuste ?? '', ajuste: d.ajuste,
    };
  });
  // `clave` no cambia al eliminar otra fila (`item` sí se renumera): la fila abierta sigue siendo la misma.
  return [...lq, ...dp].map((f, i) => ({ ...f, item: i + 1, clave: `${f.tipo}-${f.documento}` }));
}

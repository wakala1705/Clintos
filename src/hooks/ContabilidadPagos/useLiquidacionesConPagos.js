import { useMemo } from 'react';
import { LIQUIDACIONES } from '../ComprobantesEgreso/mockLiquidaciones.js';
import { useComprobantes } from '../ComprobantesEgreso/useComprobantes.js';
import { conPagos } from './pagosFacturas.js';

/** Liquidaciones por pagar con los pagos de los comprobantes de egreso contabilizados. */
export function useLiquidacionesConPagos() {
  const comprobantes = useComprobantes();
  return useMemo(() => conPagos(LIQUIDACIONES, comprobantes, 'liquidaciones'), [comprobantes]);
}

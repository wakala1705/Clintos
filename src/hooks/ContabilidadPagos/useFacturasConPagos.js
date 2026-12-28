import { useMemo } from 'react';
import { useComprobantes } from '../ComprobantesEgreso/useComprobantes.js';
import { useFacturas } from '../DocumentosPorPagar/useFacturas.js';
import { conPagos } from './pagosFacturas.js';

/** Todas las facturas por pagar con los pagos de los comprobantes de egreso contabilizados. */
export function useFacturasConPagos() {
  const facturas = useFacturas();
  const comprobantes = useComprobantes();
  return useMemo(() => conPagos(facturas, comprobantes), [facturas, comprobantes]);
}

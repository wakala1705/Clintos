import './TotalesStrip.css';
import { formatMoneda } from '@/hooks/DocumentosPorPagar/formato';

const CAMPOS = [
  { key: 'neto', label: 'Neto' },
  { key: 'iva', label: 'IVA' },
  { key: 'retefuente', label: 'Retefuente' },
  { key: 'reteica', label: 'Reteica' },
  { key: 'reteiva', label: 'Reteiva' },
  { key: 'sobretasa', label: 'Sobretasas' },
  { key: 'descuento', label: 'Descuento' },
  { key: 'total', label: 'Total', destacado: true },
];

// Franja de totales del documento (suma de todos sus ítems, ver calculos.js). Con `pago`
// (estadoPago.js) agrega una segunda fila con lo que ya cubren los anticipos y los pagos y el
// saldo por pagar, debajo de Total; una anulada no la lleva (ya no se paga).
export default function TotalesStrip({ totales, pago }) {
  return (
    <dl className="dpp-totales dpp-totales-documento" aria-label="Totales de la factura">
      {CAMPOS.map((c) => (
        <div key={c.key} className={`dpp-total-cell${c.destacado ? ' destacado' : ''}`}>
          <dt>{c.label}</dt>
          <dd>{formatMoneda(totales[c.key])}</dd>
        </div>
      ))}
      {pago && (
        <>
          <div className="dpp-total-cell dpp-saldo-anticipos">
            <dt>Anticipos aplicados</dt>
            <dd>{formatMoneda(pago.anticipos)}</dd>
          </div>
          <div className="dpp-total-cell dpp-saldo-pagado">
            <dt>Pagado (egresos y caja menor)</dt>
            <dd>{formatMoneda(pago.pagado)}</dd>
          </div>
          <div className="dpp-total-cell dpp-saldo destacado">
            <dt>Saldo por pagar</dt>
            <dd>{formatMoneda(pago.saldo)}</dd>
          </div>
        </>
      )}
    </dl>
  );
}

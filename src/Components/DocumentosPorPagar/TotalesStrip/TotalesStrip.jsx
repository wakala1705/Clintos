import { LuInfo } from 'react-icons/lu';
import './TotalesStrip.css';
import Tooltip from '@/Components/Tooltip/Tooltip';
import { retencionesDe } from '@/hooks/DocumentosPorPagar/calculos';
import { formatMoneda } from '@/hooks/DocumentosPorPagar/formato';

// Cifra con su signo (+ suma, − resta) cuando no es cero; el cero va atenuado.
function Celda({ label, valor, signo, destacado = false, ayuda }) {
  const cifra = valor && signo ? `${signo} ${formatMoneda(valor)}` : formatMoneda(valor);
  return (
    <div className={`dpp-total-cell${destacado ? ' destacado' : ''}${!valor && !destacado ? ' dpp-total-cero' : ''}`}>
      <dt>
        {label}
        {ayuda && (
          <Tooltip content={ayuda}>
            <LuInfo className="icon dpp-total-ayuda" aria-label={`Desglose de ${label.toLowerCase()}: ${ayuda}`} role="img" />
          </Tooltip>
        )}
      </dt>
      <dd>{cifra}</dd>
    </div>
  );
}

// Franja de totales del documento (suma de todos sus ítems, ver calculos.js), leída como una
// fórmula de izquierda a derecha: Neto + IVA − Retenciones − Descuento = Total; y con `pago`
// (estadoPago.js), − Anticipos − Pagado = Saldo por pagar. Las retenciones (retefuente,
// reteica, reteiva, sobretasa) van en una sola cifra con su desglose en un tooltip. Una
// anulada no lleva la parte del pago (ya no se paga).
export default function TotalesStrip({ totales, pago }) {
  const desglose = [
    `Retefuente ${formatMoneda(totales.retefuente)}`, `Reteica ${formatMoneda(totales.reteica)}`,
    `Reteiva ${formatMoneda(totales.reteiva)}`, `Sobretasa ${formatMoneda(totales.sobretasa)}`,
    totales.retecree > 0 && `Retecree ${formatMoneda(totales.retecree)}`,
  ].filter(Boolean).join(' · ');

  return (
    <dl className={`dpp-totales dpp-totales-documento${pago ? ' con-pago' : ''}`} aria-label="Totales de la factura">
      <Celda label="Neto" valor={totales.neto} />
      <Celda label="IVA" valor={totales.iva} signo="+" />
      <Celda label="Retenciones" valor={retencionesDe(totales)} signo="−" ayuda={desglose} />
      <Celda label="Descuento" valor={totales.descuento} signo="−" />
      <Celda label="Total" valor={totales.total} destacado />
      {pago && (
        <>
          <Celda label="Anticipos aplicados" valor={pago.anticipos} signo="−" />
          <Celda label="Pagado" valor={pago.pagado} signo="−" ayuda="Comprobantes de egreso y egresos de caja menor" />
          <Celda label="Saldo por pagar" valor={pago.saldo} destacado />
        </>
      )}
    </dl>
  );
}

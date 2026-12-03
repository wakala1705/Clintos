import './ComprobanteTotalesStrip.css';
import { formatMoneda } from '@/hooks/DocumentosPorPagar/formato';

const CAMPOS = [
  { key: 'cancelado', label: 'Total cancelado facturas' },
  { key: 'ajustes', label: 'Total ajustes facturas' },
  { key: 'ingreso', label: 'Total ingreso facturas' },
  { key: 'egreso', label: 'Total egreso', destacado: true },
];

// Franja de totales del comprobante (ver hooks/ComprobantesEgreso/totales.js).
export default function ComprobanteTotalesStrip({ totales }) {
  return (
    <dl className="ce-totales" aria-label="Totales del comprobante">
      {CAMPOS.map((c) => (
        <div key={c.key} className={`ce-total-cell${c.destacado ? ' destacado' : ''}`}>
          <dt>{c.label}</dt>
          <dd>{formatMoneda(totales[c.key])}</dd>
        </div>
      ))}
    </dl>
  );
}

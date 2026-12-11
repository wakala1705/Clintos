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

// Franja de totales del documento (suma de todos sus ítems, ver calculos.js).
export default function TotalesStrip({ totales }) {
  return (
    <dl className="dpp-totales dpp-totales-documento" aria-label="Totales del documento">
      {CAMPOS.map((c) => (
        <div key={c.key} className={`dpp-total-cell${c.destacado ? ' destacado' : ''}`}>
          <dt>{c.label}</dt>
          <dd>{formatMoneda(totales[c.key])}</dd>
        </div>
      ))}
    </dl>
  );
}

import './ComprobanteTotalesStrip.css';
import { formatMoneda } from '@/hooks/DocumentosPorPagar/formato';

// Cada etiqueta dice qué suma (antes decían "facturas", pero la pestaña Facturas no entra en
// ningún total). La fórmula de "Total egreso" sigue pendiente de validar con contabilidad.
export const CAMPOS_TOTALES = [
  { key: 'cancelado', label: 'Pagado a documentos por pagar' },
  { key: 'ajustes', label: 'Ajustes a documentos por pagar' },
  { key: 'ingreso', label: 'Pagado a liquidaciones' },
  { key: 'egreso', label: 'Total egreso', destacado: true },
];

// Franja de totales del comprobante (ver hooks/ComprobantesEgreso/totales.js).
export default function ComprobanteTotalesStrip({ totales }) {
  return (
    <dl className="ce-totales" aria-label="Totales del comprobante">
      {CAMPOS_TOTALES.map((c) => (
        <div key={c.key} className={`ce-total-cell${c.destacado ? ' destacado' : ''}`}>
          <dt>{c.label}</dt>
          <dd>{formatMoneda(totales[c.key])}</dd>
        </div>
      ))}
    </dl>
  );
}

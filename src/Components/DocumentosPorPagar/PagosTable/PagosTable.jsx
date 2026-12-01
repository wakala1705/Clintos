import { LuInbox } from 'react-icons/lu';
import './PagosTable.css';
import Badge from '@/Components/Badge/Badge';
import { formatFecha, formatMoneda } from '@/hooks/DocumentosPorPagar/formato';

// Pagos del documento seleccionado: `variante` "comprobantes" (comprobantes de
// egreso) o "cajaMenor" (egresos de caja menor). Base de tabla en ../shared/shared.css.
export default function PagosTable({ variante, filas }) {
  const esComprobante = variante === 'comprobantes';

  if (filas.length === 0) {
    return (
      <div className="dpp-empty" role="status">
        <LuInbox className="icon" aria-hidden="true" />
        <p>{esComprobante ? 'Este documento no tiene comprobantes de egreso.' : 'Este documento no tiene egresos de caja menor.'}</p>
      </div>
    );
  }

  return (
    <div className="dpp-table-wrap">
      <table className="dpp-table">
        <thead>
          {esComprobante ? (
            <tr>
              <th>Número</th>
              <th>N° cheque</th>
              <th>Id. cuenta</th>
              <th>Electrónico</th>
              <th>Fecha</th>
              <th className="dpp-num">Total</th>
            </tr>
          ) : (
            <tr>
              <th>Número</th>
              <th className="dpp-num">Valor pago</th>
            </tr>
          )}
        </thead>
        <tbody>
          {filas.map((f) => (esComprobante ? (
            <tr key={f.numero}>
              <td className="dpp-strong">{f.numero}</td>
              <td>{f.noCheque}</td>
              <td>{f.idCuenta}</td>
              <td><Badge tone={f.elec ? 'info' : 'neutral'}>{f.elec ? 'Sí' : 'No'}</Badge></td>
              <td>{formatFecha(f.fecha)}</td>
              <td className="dpp-num dpp-strong">{formatMoneda(f.total)}</td>
            </tr>
          ) : (
            <tr key={f.numero}>
              <td className="dpp-strong">{f.numero}</td>
              <td className="dpp-num dpp-strong">{formatMoneda(f.valorPago)}</td>
            </tr>
          )))}
        </tbody>
      </table>
    </div>
  );
}

import { LuEye, LuPencil, LuPrinter, LuSearchX } from 'react-icons/lu';
import './ComprobantesTable.css';
import Badge from '@/Components/Badge/Badge';
import DropdownMenu from '@/Components/DropdownMenu/DropdownMenu';
import Tooltip from '@/Components/Tooltip/Tooltip';
import { formatFecha, formatMoneda } from '@/hooks/DocumentosPorPagar/formato';
import { ESTADO_LABEL, ESTADO_TONE } from '@/hooks/ComprobantesEgreso/mockComprobantes';
import { calcularTotales } from '@/hooks/ComprobantesEgreso/totales';
import { admiteCambios } from '@/hooks/ComprobantesEgreso/estados';

// Lista maestra de comprobantes. Click / Enter en una fila la selecciona (el
// detalle se muestra debajo). Estilos de tabla base (.ce-table, .ce-num…) en
// ../shared/shared.css.
export default function ComprobantesTable({
  comprobantes, seleccionadoId, onSeleccionar, onAccion,
}) {
  if (comprobantes.length === 0) {
    return (
      <div className="ce-empty" role="status">
        <LuSearchX className="icon" aria-hidden="true" />
        <p>No hay comprobantes que coincidan con los filtros.</p>
      </div>
    );
  }

  return (
    <div className="ce-table-wrap">
      <table className="ce-table ce-comp-table">
        <thead>
          <tr>
            <th>Número</th>
            <th>Fecha</th>
            <th>Sede</th>
            <th>Cía.</th>
            <th>C. costo</th>
            <th>Tercero</th>
            <th>Cta. desembolso</th>
            <th className="ce-num">N° cheque</th>
            <th>Estado</th>
            <th className="ce-num">Total</th>
            <th>Concepto</th>
            <th className="ce-num">Che. postf.</th>
            <th>Fecha pago</th>
            <th>Apertura</th>
            <th className="ce-num">Control CP</th>
            <th className="ce-th-acciones"><span className="sr-only">Acciones</span></th>
          </tr>
        </thead>
        <tbody>
          {comprobantes.map((c) => {
            const seleccionado = c.numero === seleccionadoId;
            const sinCambios = !admiteCambios(c);
            const items = [
              { id: 'imprimir', label: 'Imprimir', icon: LuPrinter, onSelect: () => onAccion('imprimir', c) },
              { id: 'editar', label: 'Editar', icon: LuPencil, disabled: sinCambios, onSelect: () => onAccion('editar', c) },
            ];
            return (
              <tr
                key={c.numero}
                className={seleccionado ? 'selected' : undefined}
                aria-selected={seleccionado}
                tabIndex={0}
                onClick={() => onSeleccionar(c.numero)}
                onKeyDown={(e) => { if (e.key === 'Enter') onSeleccionar(c.numero); }}
              >
                <td className="ce-strong">{c.numero}</td>
                <td>{formatFecha(c.fecha)}</td>
                <td>{c.sede}</td>
                <td>{c.cia}</td>
                <td>{c.cCosto}</td>
                <td>
                  <div className="ce-cell-2">
                    <span className="ce-main ce-ellipsis ce-tercero" title={c.razonSocial}>{c.razonSocial}</span>
                    <span className="ce-sub">Id: {c.idTercero}</span>
                  </div>
                </td>
                <td>{c.ctaDesembolso}</td>
                <td className="ce-num">{c.noCheque}</td>
                <td><Badge tone={ESTADO_TONE[c.estado]}>{ESTADO_LABEL[c.estado]}</Badge></td>
                <td className="ce-num ce-strong">{formatMoneda(calcularTotales(c).egreso)}</td>
                <td><span className="ce-ellipsis" title={c.concepto}>{c.concepto}</span></td>
                <td className="ce-num">{c.chePostf}</td>
                <td>{formatFecha(c.fechaPago)}</td>
                <td>{c.apertura}</td>
                <td className="ce-num">{c.controlCP}</td>
                <td className="ce-td-acciones" onClick={(e) => e.stopPropagation()}>
                  <div className="ce-row-actions">
                    <Tooltip content="Ver detalle">
                      <button
                        type="button"
                        className="ce-row-action-btn"
                        aria-label={`Ver detalle del comprobante ${c.numero}`}
                        onClick={() => onSeleccionar(c.numero)}
                      >
                        <LuEye className="ce-row-action-icon" aria-hidden="true" />
                      </button>
                    </Tooltip>
                    <DropdownMenu label={`Más acciones para el comprobante ${c.numero}`} items={items} />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

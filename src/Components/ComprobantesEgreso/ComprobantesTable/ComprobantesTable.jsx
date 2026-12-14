import { LuEye, LuPencil, LuPrinter, LuSearchX } from 'react-icons/lu';
import './ComprobantesTable.css';
import Badge from '@/Components/Badge/Badge';
import DropdownMenu from '@/Components/DropdownMenu/DropdownMenu';
import Tooltip from '@/Components/Tooltip/Tooltip';
import { formatFecha, formatMoneda } from '@/hooks/DocumentosPorPagar/formato';
import { ESTADO_LABEL, ESTADO_TONE } from '@/hooks/ComprobantesEgreso/mockComprobantes';
import { calcularTotales } from '@/hooks/ComprobantesEgreso/totales';
import { admiteCambios } from '@/hooks/ComprobantesEgreso/estados';
import {
  COLUMNAS_DEFAULT, lineaUbicacion, mostrarFechaPago, tieneCheque,
} from '@/hooks/ComprobantesEgreso/columnas';

// Lista maestra de comprobantes. Click / Enter en una fila la selecciona (el
// detalle se muestra debajo). Estilos de tabla base (.ce-table, .ce-num…) en
// ../shared/shared.css.
//
// Orden: la fila se lee como una frase (qué → cuándo → a quién → por qué → cómo se
// pagó → cuánto → estado → acciones). Lo secundario va en la segunda línea de cada
// celda. `columnas` (ver hooks/ComprobantesEgreso/columnas.js) dice qué partes
// opcionales se ven: Cia/Sede/C. costo bajo el número, fecha de pago bajo la fecha
// (solo si difiere), la columna Desembolso y la columna Control CP.
export default function ComprobantesTable({
  comprobantes, seleccionadoId, onSeleccionar, onAccion, columnas = COLUMNAS_DEFAULT,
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
            <th>Tercero</th>
            <th className="ce-col-concepto">Concepto</th>
            {columnas.desembolso && <th>Desembolso</th>}
            <th className="ce-num ce-col-total">Total</th>
            <th>Estado</th>
            {columnas.controlCP && <th className="ce-num">Control CP</th>}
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
            const ubicacion = lineaUbicacion(c, columnas);
            return (
              <tr
                key={c.numero}
                className={seleccionado ? 'selected' : undefined}
                aria-selected={seleccionado}
                tabIndex={0}
                onClick={() => onSeleccionar(c.numero)}
                onKeyDown={(e) => { if (e.key === 'Enter') onSeleccionar(c.numero); }}
              >
                <td>
                  <div className="ce-cell-2">
                    <span className="ce-strong">{c.numero}</span>
                    {ubicacion && <span className="ce-sub">{ubicacion}</span>}
                  </div>
                </td>
                <td>
                  <div className="ce-cell-2">
                    <span>{formatFecha(c.fecha)}</span>
                    {mostrarFechaPago(c, columnas) && (
                      <span className="ce-sub">Pago {formatFecha(c.fechaPago)}</span>
                    )}
                  </div>
                </td>
                <td>
                  <div className="ce-cell-2">
                    <span className="ce-main ce-ellipsis ce-tercero" title={c.razonSocial}>{c.razonSocial}</span>
                    <span className="ce-sub">Id: {c.idTercero}</span>
                  </div>
                </td>
                <td className="ce-col-concepto">
                  <span className="ce-ellipsis ce-concepto" title={c.concepto}>{c.concepto}</span>
                </td>
                {columnas.desembolso && (
                  <td>
                    <div className="ce-cell-2">
                      <span>{c.ctaDesembolso}</span>
                      {tieneCheque(c.noCheque) && <span className="ce-sub">Cheque {c.noCheque}</span>}
                    </div>
                  </td>
                )}
                <td className="ce-num ce-strong ce-col-total">{formatMoneda(calcularTotales(c).egreso)}</td>
                <td><Badge tone={ESTADO_TONE[c.estado]}>{ESTADO_LABEL[c.estado]}</Badge></td>
                {columnas.controlCP && <td className="ce-num">{c.controlCP}</td>}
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

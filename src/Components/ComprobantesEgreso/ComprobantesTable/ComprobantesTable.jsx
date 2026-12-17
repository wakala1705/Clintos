import { useEffect, useRef, useState } from 'react';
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
  COLUMNAS_DEFAULT, lineaUbicacion, tieneCheque,
} from '@/hooks/ComprobantesEgreso/columnas';

// Lista maestra de comprobantes. Click / Enter en una fila la selecciona (el
// detalle se muestra debajo). Estilos de tabla base (.ce-table, .ce-num…) en
// ../shared/shared.css.
//
// Orden: la fila se lee como una frase (qué → cuándo → a quién → por qué → cómo se
// pagó → cuánto → estado → acciones). Lo secundario va en la segunda línea de cada
// celda. `columnas` (ver hooks/ComprobantesEgreso/columnas.js) dice qué partes
// opcionales se ven: Cia/Sede/C. costo bajo el número y las columnas Fecha pago
// (junto a Fecha), Cta. desembolso, N° cheque ("—" si no hay) y Control CP.
export default function ComprobantesTable({
  comprobantes, seleccionadoId, onSeleccionar, onAccion, columnas = COLUMNAS_DEFAULT,
}) {
  // Divisor de la columna fija de acciones solo si la tabla se desplaza en horizontal
  // (mismo patrón que AnticiposTable).
  const wrapRef = useRef(null);
  const [conScrollX, setConScrollX] = useState(false);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const medir = () => setConScrollX(el.scrollWidth > el.clientWidth + 1);
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, [comprobantes.length]);

  if (comprobantes.length === 0) {
    return (
      <div className="ce-empty" role="status">
        <LuSearchX className="icon" aria-hidden="true" />
        <p>No hay comprobantes que coincidan con los filtros.</p>
      </div>
    );
  }

  return (
    <div ref={wrapRef} className={`ce-table-wrap${conScrollX ? ' ce-scroll-x' : ''}`}>
      <table className="ce-table ce-comp-table">
        <thead>
          <tr>
            <th>Número</th>
            <th>Fecha</th>
            {columnas.fechaPago && <th>Fecha pago</th>}
            <th>Tercero</th>
            <th className="ce-col-concepto">Concepto</th>
            {columnas.desembolso && <th>Cta. desembolso</th>}
            {columnas.cheque && <th className="ce-num">N° cheque</th>}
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
                <td>{formatFecha(c.fecha)}</td>
                {columnas.fechaPago && <td>{formatFecha(c.fechaPago)}</td>}
                <td>
                  <div className="ce-cell-2">
                    <span className="ce-main ce-ellipsis ce-tercero" title={c.razonSocial}>{c.razonSocial}</span>
                    <span className="ce-sub">Id: {c.idTercero}</span>
                  </div>
                </td>
                <td className="ce-col-concepto">
                  <span className="ce-ellipsis ce-concepto" title={c.concepto}>{c.concepto}</span>
                </td>
                {columnas.desembolso && <td>{c.ctaDesembolso}</td>}
                {columnas.cheque && (
                  <td className="ce-num">{tieneCheque(c.noCheque) ? c.noCheque : <span className="ce-sub">—</span>}</td>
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

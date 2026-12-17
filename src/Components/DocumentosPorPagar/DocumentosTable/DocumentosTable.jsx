import './DocumentosTable.css';
import {
  LuBookCheck, LuEye, LuPencil, LuPrinter, LuSearchX, LuTriangleAlert,
} from 'react-icons/lu';
import Badge from '@/Components/Badge/Badge';
import Tooltip from '@/Components/Tooltip/Tooltip';
import DropdownMenu from '@/Components/DropdownMenu/DropdownMenu';
import { calcularTotales } from '@/hooks/DocumentosPorPagar/calculos';
import { estaVencido } from '@/hooks/DocumentosPorPagar/filtros';
import { formatFecha, formatMoneda, venceRelativo } from '@/hooks/DocumentosPorPagar/formato';
import { COLUMNAS_DEFAULT } from '@/hooks/DocumentosPorPagar/columnas';
import { PAGO_LABEL, PAGO_TONE, estadoPago } from '@/hooks/DocumentosPorPagar/estadoPago';
import {
  ESTADO_LABEL, ESTADO_TONE, ESTADOS_EDITABLES,
} from '@/hooks/DocumentosPorPagar/mockCatalogo';

// Lista maestra del catálogo. Click / Enter en una fila la selecciona (el detalle
// se muestra debajo). Estilos de tabla base (.dpp-table, .dpp-num, .dpp-cell-2…)
// en ../shared/shared.css.
// Orden de lectura: qué documento → a quién → por qué → cuándo → estado → pago → cuánto.
// Pago (estadoPago.js): comprobantes de egreso + caja menor frente al total del documento.
// El N° del documento del proveedor no va aquí: ya está en el detalle. `columnas`
// (ver hooks/DocumentosPorPagar/columnas.js) agrega Tipo de documento y Cia / Sede /
// C. costo como columnas opcionales.
export default function DocumentosTable({
  documentos, seleccionadoId, hoy, onSeleccionar, onAccion, columnas = COLUMNAS_DEFAULT,
}) {
  if (documentos.length === 0) {
    return (
      <div className="dpp-empty" role="status">
        <LuSearchX className="icon" aria-hidden="true" />
        <p>No hay documentos que coincidan con los filtros.</p>
      </div>
    );
  }

  return (
    <div className="dpp-table-wrap">
      <table className="dpp-table dpp-docs-table">
        <thead>
          <tr>
            <th>Número</th>
            {columnas.tipoDoc && <th>Tipo de documento</th>}
            {columnas.cia && <th>Cia</th>}
            {columnas.sede && <th>Sede</th>}
            {columnas.cCosto && <th>C. costo</th>}
            <th>Tercero</th>
            <th>Concepto</th>
            <th>Fecha</th>
            <th>Vence</th>
            <th>Estado</th>
            <th>Pago</th>
            <th className="dpp-num">Total</th>
            <th className="dpp-th-acciones"><span className="sr-only">Acciones</span></th>
          </tr>
        </thead>
        <tbody>
          {documentos.map((d) => {
            const seleccionado = d.numero === seleccionadoId;
            const vencido = estaVencido(d, hoy);
            const total = calcularTotales(d.items).total;
            const pago = estadoPago(d);
            // Mismas acciones y orden que el pie del modal de detalle: un borrador se edita
            // y contabiliza (con al menos un detalle); solo un contabilizado se imprime.
            const editable = ESTADOS_EDITABLES.includes(d.estado);
            const sinDetalle = d.items.length === 0;
            const items = [
              editable && { id: 'editar', label: 'Editar', icon: LuPencil, onSelect: () => onAccion('editar', d) },
              d.estado === 'contabilizado' && { id: 'imprimir', label: 'Imprimir', icon: LuPrinter, onSelect: () => onAccion('imprimir', d) },
              editable && {
                id: 'contabilizar', label: 'Contabilizar', icon: LuBookCheck, onSelect: () => onAccion('contabilizar', d), disabled: sinDetalle,
              },
            ].filter(Boolean);
            return (
              <tr
                key={d.numero}
                className={seleccionado ? 'selected' : undefined}
                aria-selected={seleccionado}
                tabIndex={0}
                onClick={() => onSeleccionar(d.numero)}
                onKeyDown={(e) => { if (e.key === 'Enter') onSeleccionar(d.numero); }}
              >
                <td><span className="dpp-strong">{d.numero}</span></td>
                {columnas.tipoDoc && <td>{d.tipoDoc}</td>}
                {columnas.cia && <td>{d.cia}</td>}
                {columnas.sede && <td>{d.sede}</td>}
                {columnas.cCosto && <td>{d.cCosto}</td>}
                <td>
                  <div className="dpp-cell-2">
                    <span className="dpp-main dpp-ellipsis dpp-tercero" title={d.razonSocial}>{d.razonSocial}</span>
                    <span className="dpp-sub">Id: {d.idTercero}</span>
                  </div>
                </td>
                <td><span className="dpp-ellipsis" title={d.concepto}>{d.concepto}</span></td>
                <td>{formatFecha(d.fecha)}</td>
                <td>
                  <div className="dpp-cell-2">
                    <span className={vencido ? 'dpp-vencido' : undefined}>
                      {vencido && (
                        <Tooltip content="Documento vencido">
                          <LuTriangleAlert className="icon dpp-vencido-icon" aria-label="Documento vencido" role="img" />
                        </Tooltip>
                      )}
                      {formatFecha(d.vence)}
                    </span>
                    <span className={`dpp-sub${vencido ? ' dpp-vencido-sub' : ''}`}>{venceRelativo(d.vence, hoy)}</span>
                  </div>
                </td>
                <td><Badge tone={ESTADO_TONE[d.estado]}>{ESTADO_LABEL[d.estado]}</Badge></td>
                <td>
                  {pago.tipo === 'sin' ? (
                    <span className="dpp-muted" aria-label="Sin comprobantes de egreso">—</span>
                  ) : (
                    <Badge tone={PAGO_TONE[pago.tipo]} dot>{PAGO_LABEL[pago.tipo]}</Badge>
                  )}
                </td>
                <td className="dpp-num dpp-strong">{formatMoneda(total)}</td>
                <td className="dpp-td-acciones" onClick={(e) => e.stopPropagation()}>
                  <div className="dpp-row-actions">
                    <Tooltip content="Ver detalle">
                      <button
                        type="button"
                        className="dpp-row-action-btn"
                        aria-label={`Ver detalle del documento ${d.numero}`}
                        onClick={() => onSeleccionar(d.numero)}
                      >
                        <LuEye className="dpp-row-action-icon" aria-hidden="true" />
                      </button>
                    </Tooltip>
                    <DropdownMenu label={`Más acciones para el documento ${d.numero}`} items={items} emptyLabel="Sin acciones disponibles" />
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

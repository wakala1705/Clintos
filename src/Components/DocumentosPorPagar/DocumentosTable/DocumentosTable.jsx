import './DocumentosTable.css';
import {
  LuBookCheck, LuEye, LuPencil, LuPrinter, LuSearchX, LuTriangleAlert,
} from 'react-icons/lu';
import Badge from '@/Components/Badge/Badge';
import Tooltip from '@/Components/Tooltip/Tooltip';
import DropdownMenu from '@/Components/DropdownMenu/DropdownMenu';
import { calcularTotales } from '@/hooks/DocumentosPorPagar/calculos';
import { estaVencido } from '@/hooks/DocumentosPorPagar/filtros';
import { formatFecha, formatMoneda } from '@/hooks/DocumentosPorPagar/formato';
import {
  ESTADO_LABEL, ESTADO_TONE, ESTADOS_EDITABLES,
} from '@/hooks/DocumentosPorPagar/mockCatalogo';

// Lista maestra del catálogo. Click / Enter en una fila la selecciona (el detalle
// se muestra debajo). Estilos de tabla base (.dpp-table, .dpp-num, .dpp-cell-2…)
// en ../shared/shared.css.
export default function DocumentosTable({
  documentos, seleccionadoId, hoy, onSeleccionar, onAccion,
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
            <th>Fecha</th>
            <th>Estado</th>
            <th>Tercero</th>
            <th>Tipo de documento</th>
            <th>N° documento</th>
            <th>Vence</th>
            <th>Concepto</th>
            <th className="dpp-num">Total</th>
            <th className="dpp-th-acciones"><span className="sr-only">Acciones</span></th>
          </tr>
        </thead>
        <tbody>
          {documentos.map((d) => {
            const seleccionado = d.numero === seleccionadoId;
            const vencido = estaVencido(d, hoy);
            const total = calcularTotales(d.items).total;
            // Mismas acciones y orden que el pie del modal de detalle: un borrador se edita,
            // imprime y contabiliza (con al menos un detalle); un contabilizado solo se imprime.
            const editable = ESTADOS_EDITABLES.includes(d.estado);
            const sinDetalle = d.items.length === 0;
            const items = [
              editable && { id: 'editar', label: 'Editar', icon: LuPencil, onSelect: () => onAccion('editar', d) },
              { id: 'imprimir', label: 'Imprimir', icon: LuPrinter, onSelect: () => onAccion('imprimir', d) },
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
                <td>
                  <div className="dpp-cell-2">
                    <span className="dpp-strong">{d.numero}</span>
                    <span className="dpp-sub">Cia {d.cia} · Sede {d.sede} · C. Costo {d.cCosto}</span>
                  </div>
                </td>
                <td>{formatFecha(d.fecha)}</td>
                <td><Badge tone={ESTADO_TONE[d.estado]}>{ESTADO_LABEL[d.estado]}</Badge></td>
                <td>
                  <div className="dpp-cell-2">
                    <span className="dpp-main dpp-ellipsis dpp-tercero" title={d.razonSocial}>{d.razonSocial}</span>
                    <span className="dpp-sub">Id: {d.idTercero}</span>
                  </div>
                </td>
                <td>{d.tipoDoc}</td>
                <td>{d.noDocumento}</td>
                <td>
                  <span className={vencido ? 'dpp-vencido' : undefined}>
                    {vencido && (
                      <Tooltip content="Documento vencido">
                        <LuTriangleAlert className="icon dpp-vencido-icon" aria-label="Documento vencido" role="img" />
                      </Tooltip>
                    )}
                    {formatFecha(d.vence)}
                  </span>
                </td>
                <td><span className="dpp-ellipsis" title={d.concepto}>{d.concepto}</span></td>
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
                    <DropdownMenu label={`Más acciones para el documento ${d.numero}`} items={items} />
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

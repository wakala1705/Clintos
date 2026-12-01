import './DocumentosTable.css';
import {
  LuBan, LuEye, LuPencil, LuPrinter, LuSearchX,
} from 'react-icons/lu';
import Badge from '@/Components/Badge/Badge';
import DropdownMenu from '@/Components/DropdownMenu/DropdownMenu';
import { calcularTotales } from '@/hooks/DocumentosPorPagar/calculos';
import { estaVencido } from '@/hooks/DocumentosPorPagar/filtros';
import { formatFecha, formatMoneda } from '@/hooks/DocumentosPorPagar/formato';
import {
  ESTADOS_ANULABLES, ESTADOS_EDITABLES, ESTADO_LABEL, ESTADO_TONE,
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
            <th>Documento</th>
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
            const items = [
              { id: 'ver', label: 'Ver detalle', icon: LuEye, onSelect: () => onSeleccionar(d.numero) },
              { id: 'imprimir', label: 'Imprimir', icon: LuPrinter, onSelect: () => onAccion('imprimir', d) },
              {
                id: 'editar', label: 'Editar', icon: LuPencil, disabled: !ESTADOS_EDITABLES.includes(d.estado), onSelect: () => onAccion('editar', d),
              },
              {
                id: 'anular', label: 'Anular', icon: LuBan, tone: 'danger', dividerBefore: true, disabled: !ESTADOS_ANULABLES.includes(d.estado), onSelect: () => onAccion('anular', d),
              },
            ];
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
                    <span className="dpp-sub">Cia {d.cia} · Sede {d.sede} · CC {d.cCosto}</span>
                  </div>
                </td>
                <td>{formatFecha(d.fecha)}</td>
                <td><Badge tone={ESTADO_TONE[d.estado]}>{ESTADO_LABEL[d.estado]}</Badge></td>
                <td>
                  <div className="dpp-cell-2">
                    <span className="dpp-main dpp-ellipsis" title={d.razonSocial}>{d.razonSocial}</span>
                    <span className="dpp-sub">Id: {d.idTercero}</span>
                  </div>
                </td>
                <td>
                  <div className="dpp-cell-2">
                    <span className="dpp-main">{d.tipoDoc}</span>
                    <span className="dpp-sub">N° {d.noDocumento}</span>
                  </div>
                </td>
                <td>
                  <span className={vencido ? 'dpp-vencido' : undefined}>
                    {formatFecha(d.vence)}
                    {vencido && <span className="dpp-sub dpp-vencido-label">Vencido</span>}
                  </span>
                </td>
                <td><span className="dpp-ellipsis" title={d.concepto}>{d.concepto}</span></td>
                <td className="dpp-num dpp-strong">{formatMoneda(total)}</td>
                <td className="dpp-td-acciones" onClick={(e) => e.stopPropagation()}>
                  <DropdownMenu label={`Más acciones para el documento ${d.numero}`} items={items} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

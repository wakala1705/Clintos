'use client';

import { Fragment, useState } from 'react';
import {
  LuBan, LuChevronRight, LuEye, LuListTree, LuPencil, LuPrinter, LuSearchX,
} from 'react-icons/lu';
import './AnticiposTable.css';
import Badge from '@/Components/Badge/Badge';
import DropdownMenu from '@/Components/DropdownMenu/DropdownMenu';
import Tooltip from '@/Components/Tooltip/Tooltip';
import { formatFecha, formatMoneda } from '@/hooks/DocumentosPorPagar/formato';
import { ESTADO_LABEL, ESTADO_TONE, anticipoAnulable, anticipoEditable } from '@/hooks/ComprobantesEgreso/anticipos';

// Lista de anticipos (un CE por fila). El chevron despliega debajo los documentos por
// pagar (DP) que aplicaron ese anticipo. Base de tabla (.ce-table, .ce-num…) en
// ../shared/shared.css.
// `onAccion(accion, anticipo)`: ver | imprimir | editar | anular. Clic / Enter en la fila, el ojo
// y "Ver detalle" del menú abren el detalle (como en ComprobantesTable). "Ver aplicaciones" lo resuelve la
// tabla (despliega la fila). Un anticipo aplicado o anulado no se edita ni se anula.
export default function AnticiposTable({ anticipos, onAccion }) {
  const [abiertos, setAbiertos] = useState(() => new Set());

  function alternar(numero) {
    setAbiertos((s) => {
      const next = new Set(s);
      if (next.has(numero)) next.delete(numero);
      else next.add(numero);
      return next;
    });
  }

  if (anticipos.length === 0) {
    return (
      <div className="ce-empty" role="status">
        <LuSearchX className="icon" aria-hidden="true" />
        <p>No hay anticipos que coincidan con los filtros.</p>
      </div>
    );
  }

  return (
    <div className="ce-table-wrap">
      <table className="ce-table ant-table">
        <thead>
          <tr>
            <th className="ant-col-toggle"><span className="sr-only">Aplicaciones</span></th>
            <th>Número</th>
            <th>Fecha</th>
            <th>Tercero</th>
            <th className="ant-col-concepto">Concepto</th>
            <th className="ce-num">Anticipo</th>
            <th className="ce-num">Aplicado</th>
            <th className="ce-num">Pendiente</th>
            <th>Estado</th>
            <th className="ant-th-acciones"><span className="sr-only">Acciones</span></th>
          </tr>
        </thead>
        <tbody>
          {anticipos.map((a) => {
            const abierto = abiertos.has(a.numero);
            const conAplicaciones = a.aplicaciones.length > 0;
            const anulado = a.estado === 'anulado';
            const detalleId = `ant-aplicaciones-${a.numero}`;
            const items = [
              { id: 'ver', label: 'Ver detalle', icon: LuEye, onSelect: () => onAccion?.('ver', a) },
              {
                id: 'aplicaciones', label: abierto ? 'Ocultar aplicaciones' : 'Ver aplicaciones', icon: LuListTree,
                disabled: !conAplicaciones, onSelect: () => alternar(a.numero),
              },
              { id: 'imprimir', label: 'Imprimir', icon: LuPrinter, onSelect: () => onAccion?.('imprimir', a) },
              { id: 'editar', label: 'Editar', icon: LuPencil, disabled: !anticipoEditable(a), onSelect: () => onAccion?.('editar', a) },
              {
                id: 'anular', label: 'Anular', icon: LuBan, tone: 'danger', dividerBefore: true,
                disabled: !anticipoAnulable(a), onSelect: () => onAccion?.('anular', a),
              },
            ];
            return (
              <Fragment key={a.numero}>
                <tr
                  className={[abierto && 'ant-row-open', anulado && 'ant-row-anulada'].filter(Boolean).join(' ') || undefined}
                  tabIndex={0}
                  onClick={() => onAccion?.('ver', a)}
                  // preventDefault: si no, el Enter llega al botón Cerrar del modal (que toma el foco al abrir) y lo cierra.
                  onKeyDown={(e) => { if (e.key === 'Enter' && e.target === e.currentTarget) { e.preventDefault(); onAccion?.('ver', a); } }}
                >
                  <td className="ant-col-toggle" onClick={(e) => e.stopPropagation()}>
                    {conAplicaciones && (
                      <button
                        type="button"
                        className="ant-toggle"
                        aria-expanded={abierto}
                        aria-controls={abierto ? detalleId : undefined}
                        aria-label={`${abierto ? 'Ocultar' : 'Ver'} aplicaciones del anticipo ${a.numero}`}
                        onClick={() => alternar(a.numero)}
                      >
                        <LuChevronRight className="ant-toggle-icon" aria-hidden="true" />
                      </button>
                    )}
                  </td>
                  <td>
                    <div className="ce-cell-2">
                      <span className="ce-strong">{a.numero}</span>
                      <span className="ce-sub">
                        {anulado ? `Anulado · ${formatFecha(a.fechaAnulacion)}` : conAplicaciones ? `${a.aplicaciones.length} ${a.aplicaciones.length === 1 ? 'aplicación' : 'aplicaciones'}` : 'Sin aplicaciones'}
                      </span>
                    </div>
                  </td>
                  <td>{formatFecha(a.fecha)}</td>
                  <td>
                    <div className="ce-cell-2">
                      <span className="ce-main ant-tercero">{a.razonSocial}</span>
                      <span className="ce-sub">Id: {a.idTercero}</span>
                    </div>
                  </td>
                  <td className="ant-col-concepto">
                    <span className="ce-ellipsis ant-concepto" title={a.concepto}>{a.concepto}</span>
                  </td>
                  <td className="ce-num ant-col-anticipo">{formatMoneda(a.anticipo)}</td>
                  <td className="ce-num">{a.aplicadoTotal ? formatMoneda(a.aplicadoTotal) : <span className="ce-muted">—</span>}</td>
                  <td className="ce-num ce-strong">{anulado ? <span className="ce-muted">—</span> : formatMoneda(a.pendiente)}</td>
                  <td>
                    <Badge tone={ESTADO_TONE[a.estado]} title={anulado ? `Motivo: ${a.motivoAnulacion}` : undefined}>{ESTADO_LABEL[a.estado]}</Badge>
                  </td>
                  <td className="ant-td-acciones" onClick={(e) => e.stopPropagation()}>
                    <div className="ce-row-actions">
                      <Tooltip content="Ver detalle">
                        <button
                          type="button"
                          className="ce-row-action-btn"
                          aria-label={`Ver detalle del anticipo ${a.numero}`}
                          onClick={() => onAccion?.('ver', a)}
                        >
                          <LuEye className="ce-row-action-icon" aria-hidden="true" />
                        </button>
                      </Tooltip>
                      <DropdownMenu label={`Más acciones para el anticipo ${a.numero}`} items={items} />
                    </div>
                  </td>
                </tr>
                {abierto && a.aplicaciones.map((d, i) => (
                  <tr key={`${a.numero}-${d.numero}`} id={i === 0 ? detalleId : undefined} className="ant-row-aplicacion">
                    <td className="ant-col-toggle" />
                    <td>
                      <div className="ce-cell-2">
                        <span className="ce-main">DP {d.numero}</span>
                        <span className="ce-sub">Documento por pagar</span>
                      </div>
                    </td>
                    <td>{formatFecha(d.fecha)}</td>
                    <td />
                    <td className="ant-col-concepto">
                      <span className="ce-ellipsis ant-concepto" title={d.concepto}>{d.concepto}</span>
                    </td>
                    <td className="ce-num"><span className="ce-muted">—</span></td>
                    <td className="ce-num">{formatMoneda(d.aplicado)}</td>
                    <td className="ce-num"><span className="ce-muted">—</span></td>
                    <td />
                    <td className="ant-td-acciones" />
                  </tr>
                ))}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
